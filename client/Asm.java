import brut.androlib.smali.SmaliBuilder;
import com.android.tools.smali.dexlib2.Opcodes;
import com.android.tools.smali.dexlib2.writer.builder.DexBuilder;
import com.android.tools.smali.dexlib2.writer.io.FileDataStore;
import java.io.File;
import java.nio.file.*;
import java.util.stream.*;
import java.util.List;

public class Asm {
    public static void main(String[] args) throws Exception {
        int api = Integer.parseInt(args[2]);
        DexBuilder db = new DexBuilder(new Opcodes(api));
        SmaliBuilder sb = new SmaliBuilder(api);
        List<File> files;
        try (Stream<Path> s = Files.walk(Paths.get(args[0]))) {
            files = s.filter(p -> p.toString().endsWith(".smali")).map(p -> p.toFile()).collect(Collectors.toList());
        }
        int n = 0;
        for (File f : files) {
            if (!sb.buildFile(f, db)) {
                System.out.println("FAILED: " + f);
                System.exit(2);
            }
            n++;
        }
        System.out.println("assembled classes: " + n);
        db.writeTo(new FileDataStore(new File(args[1])));
        System.out.println("written: " + args[1]);
    }
}


