package tv.emptyepsilon.android;

import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import java.util.HashSet;
import java.util.Set;
import java.util.function.Consumer;

final class ThorController {
    private final Consumer<String> send;
    private final Set<String> pressed = new HashSet<>();
    private int x, y, aimX, aimY, hatX, hatY;
    private boolean l2, r2;

    ThorController(Consumer<String> send) { this.send = send; }

    boolean key(KeyEvent event) {
        if ((event.getSource() & InputDevice.SOURCE_GAMEPAD) != InputDevice.SOURCE_GAMEPAD &&
            (event.getSource() & InputDevice.SOURCE_DPAD) != InputDevice.SOURCE_DPAD) return false;
        String key;
        switch (event.getKeyCode()) {
            case KeyEvent.KEYCODE_BUTTON_A: key="a"; break;
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_BUTTON_B: key="b"; break;
            case KeyEvent.KEYCODE_BUTTON_X: key="x"; break;
            case KeyEvent.KEYCODE_BUTTON_Y: key="y"; break;
            case KeyEvent.KEYCODE_BUTTON_L1: key="l1"; break;
            case KeyEvent.KEYCODE_BUTTON_R1: key="r1"; break;
            case KeyEvent.KEYCODE_BUTTON_L2: key="l2"; break;
            case KeyEvent.KEYCODE_BUTTON_R2: key="r2"; break;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: key="l3"; break;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: key="r3"; break;
            case KeyEvent.KEYCODE_BUTTON_START: key="start"; break;
            case KeyEvent.KEYCODE_BUTTON_SELECT: key="select"; break;
            case KeyEvent.KEYCODE_DPAD_UP: key="up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: key="down"; break;
            case KeyEvent.KEYCODE_DPAD_LEFT: key="left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: key="right"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER: key="a"; break;
            default: return false;
        }
        if (event.getAction()==KeyEvent.ACTION_DOWN) {
            if (event.getRepeatCount()==0 || key.equals("up") || key.equals("down") || key.equals("left") || key.equals("right"))
                button(key,true,event.getRepeatCount()>0);
        } else if (event.getAction()==KeyEvent.ACTION_UP) button(key,false,false);
        return true;
    }

    boolean motion(MotionEvent event) {
        if ((event.getSource() & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK ||
                event.getActionMasked() != MotionEvent.ACTION_MOVE || event.getDevice()==null) return false;
        int nextX = axis(event,MotionEvent.AXIS_X), nextY = axis(event,MotionEvent.AXIS_Y);
        int nextAimX = axis(event,MotionEvent.AXIS_Z), nextAimY = axis(event,MotionEvent.AXIS_RZ);
        if (event.getDevice().getMotionRange(MotionEvent.AXIS_Z,event.getSource())==null)
            nextAimX = axis(event,MotionEvent.AXIS_RX);
        if (event.getDevice().getMotionRange(MotionEvent.AXIS_RZ,event.getSource())==null)
            nextAimY = axis(event,MotionEvent.AXIS_RY);
        if (nextX!=x || nextY!=y || nextAimX!=aimX || nextAimY!=aimY) {
            x=nextX; y=nextY; aimX=nextAimX; aimY=nextAimY;
            axes();
        }
        int nextHatX = Integer.compare(axis(event,MotionEvent.AXIS_HAT_X),0);
        int nextHatY = Integer.compare(axis(event,MotionEvent.AXIS_HAT_Y),0);
        if (nextHatX!=hatX) { hat("left","right",hatX,nextHatX); hatX=nextHatX; }
        if (nextHatY!=hatY) { hat("up","down",hatY,nextHatY); hatY=nextHatY; }
        boolean nextL = Math.max(event.getAxisValue(MotionEvent.AXIS_LTRIGGER),event.getAxisValue(MotionEvent.AXIS_BRAKE))>.55f;
        boolean nextR = Math.max(event.getAxisValue(MotionEvent.AXIS_RTRIGGER),event.getAxisValue(MotionEvent.AXIS_GAS))>.55f;
        if (nextL!=l2) { l2=nextL; button("l2",l2,false); }
        if (nextR!=r2) { r2=nextR; button("r2",r2,false); }
        return true;
    }

    private void hat(String negative, String positive, int before, int after) {
        if (before!=0) button(before<0 ? negative : positive,false,false);
        if (after!=0) button(after<0 ? negative : positive,true,false);
    }

    private static int axis(MotionEvent event,int axis) {
        InputDevice.MotionRange range=event.getDevice().getMotionRange(axis,event.getSource());
        float value=event.getAxisValue(axis);
        if (range==null || Math.abs(value)<Math.max(.16f,range.getFlat())) return 0;
        return Math.round(Math.max(-1f,Math.min(1f,value))*100);
    }

    private void button(String key,boolean down,boolean repeat) {
        boolean changed=down ? pressed.add(key) : pressed.remove(key);
        if (changed || repeat) send.accept("{\"key\":\""+key+"\",\"down\":"+down+",\"repeat\":"+repeat+"}");
    }

    private void axes() {
        send.accept("{\"axes\":["+x+","+y+","+aimX+","+aimY+"]}");
    }

    void reset() {
        for (String key : new HashSet<>(pressed)) button(key,false,false);
        x=y=aimX=aimY=hatX=hatY=0;
        l2=r2=false;
        axes();
    }
}
