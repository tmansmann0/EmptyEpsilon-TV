#import <AppKit/AppKit.h>
#include <errno.h>
#include <fcntl.h>
#include <sys/file.h>
#include <unistd.h>

@interface Launcher : NSObject <NSApplicationDelegate, NSWindowDelegate>
@property (strong) NSWindow *window;
@property (strong) NSTextField *status;
@property (strong) NSButton *stopButton;
@property (strong) NSTask *task;
@property (strong) NSPipe *control;
@property (copy) NSString *dataDir;
@property BOOL stopping;
@end

@implementation Launcher {
    int lockFile;
}

- (instancetype)init {
    self = [super init];
    if (self) lockFile = -1;
    return self;
}

- (void)showError:(NSString *)message {
    NSAlert *alert = [[NSAlert alloc] init];
    alert.messageText = @"EmptyEpsilon TV";
    alert.informativeText = message;
    alert.alertStyle = NSAlertStyleWarning;
    [alert runModal];
}

- (void)openDataFolder:(id)sender {
    [[NSWorkspace sharedWorkspace] openURL:[NSURL fileURLWithPath:self.dataDir isDirectory:YES]];
}

- (void)stopHost:(id)sender {
    [NSApp terminate:sender];
}

- (void)createWindow {
    self.window = [[NSWindow alloc]
        initWithContentRect:NSMakeRect(0, 0, 440, 170)
        styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable
        backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"EmptyEpsilon TV";
    self.window.delegate = self;
    self.window.releasedWhenClosed = NO;

    NSTextField *heading = [NSTextField labelWithString:@"Bridge host"];
    heading.font = [NSFont boldSystemFontOfSize:18];
    heading.frame = NSMakeRect(20, 123, 400, 26);
    [self.window.contentView addSubview:heading];

    self.status = [NSTextField wrappingLabelWithString:@"Your TV opens in your browser. Keep this host running during play. Select Stop Host when your crew is done."];
    self.status.frame = NSMakeRect(20, 56, 400, 57);
    [self.window.contentView addSubview:self.status];

    NSButton *folder = [NSButton buttonWithTitle:@"Open Data Folder" target:self action:@selector(openDataFolder:)];
    folder.frame = NSMakeRect(15, 14, 155, 34);
    [self.window.contentView addSubview:folder];

    self.stopButton = [NSButton buttonWithTitle:@"Stop Host" target:self action:@selector(stopHost:)];
    self.stopButton.frame = NSMakeRect(313, 14, 112, 34);
    [self.window.contentView addSubview:self.stopButton];

    [self.window center];
    [self.window makeKeyAndOrderFront:nil];
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    [NSApp activateIgnoringOtherApps:YES];
    NSString *override = NSProcessInfo.processInfo.environment[@"EMPTYEPSILON_TV_DATA_DIR"];
    self.dataDir = override.length ? override : [NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/EmptyEpsilon TV"];
    NSError *error = nil;
    if (![self.dataDir isAbsolutePath] || ![[NSFileManager defaultManager] createDirectoryAtPath:self.dataDir
        withIntermediateDirectories:YES attributes:@{NSFilePosixPermissions: @0700} error:&error]) {
        [self showError:[NSString stringWithFormat:@"Cannot open the game data folder. %@", error.localizedDescription ?: self.dataDir]];
        [NSApp terminate:nil];
        return;
    }

    NSString *lockPath = [self.dataDir stringByAppendingPathComponent:@".launcher.lock"];
    lockFile = open(lockPath.fileSystemRepresentation, O_CREAT | O_RDWR | O_CLOEXEC, 0600);
    if (lockFile < 0 || flock(lockFile, LOCK_EX | LOCK_NB) != 0) {
        [self showError:@"Another EmptyEpsilon TV host may be running, or its data folder is unavailable. Close the other host and try again."];
        [NSApp terminate:nil];
        return;
    }

    [self createWindow];
    NSString *bundle = NSBundle.mainBundle.bundlePath;
    NSString *root = [bundle stringByAppendingPathComponent:@"Contents/Resources/app"];
    NSString *node = [bundle stringByAppendingPathComponent:@"Contents/Helpers/node"];
    self.task = [[NSTask alloc] init];
    self.control = [NSPipe pipe];
    self.task.executableURL = [NSURL fileURLWithPath:node];
    self.task.currentDirectoryURL = [NSURL fileURLWithPath:root];
    self.task.arguments = @[[root stringByAppendingPathComponent:@"launch.mjs"], @"--managed"];
    NSMutableDictionary *environment = [NSProcessInfo.processInfo.environment mutableCopy];
    environment[@"EMPTYEPSILON_TV_DATA_DIR"] = self.dataDir;
    self.task.environment = environment;
    self.task.standardInput = self.control;
    self.task.standardOutput = NSFileHandle.fileHandleWithNullDevice;
    self.task.standardError = NSFileHandle.fileHandleWithNullDevice;

    __weak Launcher *weakSelf = self;
    self.task.terminationHandler = ^(NSTask *task) {
        dispatch_async(dispatch_get_main_queue(), ^{
            Launcher *launcher = weakSelf;
            if (task.terminationStatus != 0) {
                [launcher showError:[NSString stringWithFormat:@"The bridge exited with an error. Check launcher.log inside\n%@", launcher.dataDir]];
            }
            if (launcher.stopping) [NSApp replyToApplicationShouldTerminate:YES];
            else [NSApp terminate:nil];
        });
    };
    if (![self.task launchAndReturnError:&error]) {
        [self showError:[NSString stringWithFormat:@"Unable to launch the bundled bridge runtime. %@", error.localizedDescription]];
        self.task = nil;
        [NSApp terminate:nil];
    }
}

- (BOOL)windowShouldClose:(NSWindow *)sender {
    [NSApp terminate:nil];
    return NO;
}

- (BOOL)applicationShouldHandleReopen:(NSApplication *)sender hasVisibleWindows:(BOOL)visible {
    [self.window makeKeyAndOrderFront:nil];
    return YES;
}

- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)sender {
    if (!self.task.running) return NSTerminateNow;
    if (!self.stopping) {
        self.stopping = YES;
        self.status.stringValue = @"Stopping the bridge and saving your session…";
        self.stopButton.enabled = NO;
        [self.control.fileHandleForWriting closeFile];
    }
    return NSTerminateLater;
}

- (void)applicationWillTerminate:(NSNotification *)notification {
    if (lockFile >= 0) close(lockFile);
}
@end

int main(void) {
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        Launcher *launcher = [[Launcher alloc] init];
        app.delegate = launcher;

        NSMenu *menu = [[NSMenu alloc] init];
        NSMenuItem *entry = [[NSMenuItem alloc] init];
        [menu addItem:entry];
        NSMenu *applicationMenu = [[NSMenu alloc] initWithTitle:@"EmptyEpsilon TV"];
        [applicationMenu addItemWithTitle:@"Quit EmptyEpsilon TV" action:@selector(terminate:) keyEquivalent:@"q"];
        [menu setSubmenu:applicationMenu forItem:entry];
        app.mainMenu = menu;
        [app run];
    }
    return 0;
}
