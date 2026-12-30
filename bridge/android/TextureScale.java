import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

// Build-time tool, run by JDK 17. Nothing from java.desktop ships in the APK.
class TextureScale {
    public static void main(String[] args) throws Exception {
        ImageIO.setUseCache(false);
        int limit = Integer.parseInt(args[0]);
        long before = 0, after = 0;
        for (File file : new File(args[1]).listFiles()) {
            BufferedImage image = ImageIO.read(file);
            if (image == null) throw new IllegalArgumentException("Invalid texture " + file);
            int w = image.getWidth(), h = image.getHeight();
            before += (long) w * h;
            int size = Math.max(w, h);
            if (size > limit) {
                w = Math.max(1, Math.round((float) w * limit / size));
                h = Math.max(1, Math.round((float) h * limit / size));
                boolean jpeg = file.getName().endsWith(".jpg");
                BufferedImage reduced = new BufferedImage(w, h,
                    jpeg ? BufferedImage.TYPE_INT_RGB : BufferedImage.TYPE_INT_ARGB);
                Graphics2D g = reduced.createGraphics();
                g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                g.drawImage(image, 0, 0, w, h, null);
                g.dispose();
                if (!ImageIO.write(reduced, jpeg ? "jpg" : "png", file))
                    throw new IllegalStateException("Cannot encode " + file);
            }
            after += (long) w * h;
        }
        System.out.printf("Hangar GLB image budget at 4 bytes/pixel: %.1f MiB -> %.1f MiB%n",
            before / 262144.0, after / 262144.0);
    }
}
