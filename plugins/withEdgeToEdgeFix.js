const fs = require("fs");
const path = require("path");
const { withAppBuildGradle, withDangerousMod } = require("expo/config-plugins");

/**
 * Google Play avisa de "APIs obsoletas para la vista de extremo a extremo" (Android 15) porque React Native, Expo y
 * androidx todavía llaman a Window.setStatusBarColor / setNavigationBarColor y fijan
 * layoutInDisplayCutoutMode = DEFAULT / SHORT_EDGES (solo en Android antiguos, pero Play lo detecta igual).
 *
 * Este plugin añade al compilar un paso que reescribe esas llamadas en el bytecode:
 *  - setStatusBarColor / setNavigationBarColor: se quitan (el juego oculta las barras y dibuja de borde a borde).
 *  - layoutInDisplayCutoutMode: pasa por CutoutCompat, que usa ALWAYS en Android 11+ y no toca nada en los demás.
 * No se tocan los SDK propietarios de Google (anuncios, consentimiento y facturación): sus avisos no dependen de la app.
 */
const HELPER = "CutoutCompat";

const gradleScript = (helperClass) => `// Generado por plugins/withEdgeToEdgeFix.js: ver la explicación allí.
import com.android.build.api.instrumentation.AsmClassVisitorFactory
import com.android.build.api.instrumentation.ClassContext
import com.android.build.api.instrumentation.ClassData
import com.android.build.api.instrumentation.InstrumentationParameters
import com.android.build.api.instrumentation.InstrumentationScope
import org.objectweb.asm.ClassVisitor
import org.objectweb.asm.MethodVisitor
import org.objectweb.asm.Opcodes

abstract class EdgeToEdgeFix implements AsmClassVisitorFactory<InstrumentationParameters.None> {
  static final List<String> SKIP = [
    "com.google.android.gms.", "com.google.android.ump.", "com.android.billingclient.", "com.google.ads.",
    "${helperClass.replace(/\//g, ".")}",
  ]

  @Override
  ClassVisitor createClassVisitor(ClassContext classContext, ClassVisitor next) {
    return new EdgeToEdgeClassVisitor(next)
  }

  @Override
  boolean isInstrumentable(ClassData classData) {
    return !SKIP.any { classData.className.startsWith(it) }
  }
}

class EdgeToEdgeClassVisitor extends ClassVisitor {
  EdgeToEdgeClassVisitor(ClassVisitor next) { super(Opcodes.ASM9, next) }

  @Override
  MethodVisitor visitMethod(int access, String name, String descriptor, String signature, String[] exceptions) {
    return new EdgeToEdgeMethodVisitor(super.visitMethod(access, name, descriptor, signature, exceptions))
  }
}

class EdgeToEdgeMethodVisitor extends MethodVisitor {
  EdgeToEdgeMethodVisitor(MethodVisitor next) { super(Opcodes.ASM9, next) }

  @Override
  void visitMethodInsn(int opcode, String owner, String name, String descriptor, boolean isInterface) {
    if (opcode == Opcodes.INVOKEVIRTUAL && owner == "android/view/Window" && descriptor == "(I)V"
        && (name == "setStatusBarColor" || name == "setNavigationBarColor")) {
      // Saca de la pila la ventana y el color: la llamada desaparece sin cambiar nada más.
      super.visitInsn(Opcodes.POP2)
      return
    }
    super.visitMethodInsn(opcode, owner, name, descriptor, isInterface)
  }

  @Override
  void visitFieldInsn(int opcode, String owner, String name, String descriptor) {
    if (opcode == Opcodes.PUTFIELD && owner == "android/view/WindowManager\\$LayoutParams" && name == "layoutInDisplayCutoutMode") {
      super.visitMethodInsn(Opcodes.INVOKESTATIC, "${helperClass}", "set", "(Landroid/view/WindowManager\\$LayoutParams;I)V", false)
      return
    }
    super.visitFieldInsn(opcode, owner, name, descriptor)
  }
}

androidComponents {
  onVariants(selector().all(), { variant ->
    variant.instrumentation.transformClassesWith(EdgeToEdgeFix, InstrumentationScope.ALL) {}
  })
}
`;

const helperJava = (pkg) => `// Generado por plugins/withEdgeToEdgeFix.js.
package ${pkg};

import android.os.Build;
import android.view.WindowManager;

/** Sustituye a "layoutInDisplayCutoutMode = ..." en las librerías: de borde a borde siempre, sin valores obsoletos. */
public final class ${HELPER} {
  private ${HELPER}() {}

  public static void set(WindowManager.LayoutParams params, int requested) {
    // 3 = LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS (Android 11+). En versiones anteriores se deja el del tema.
    if (Build.VERSION.SDK_INT >= 30) params.layoutInDisplayCutoutMode = 3;
  }
}
`;

module.exports = (config) => {
  const pkg = config.android.package;
  const helperClass = `${pkg.replace(/\./g, "/")}/${HELPER}`;

  config = withDangerousMod(config, [
    "android",
    (mod) => {
      const app = path.join(mod.modRequest.platformProjectRoot, "app");
      fs.writeFileSync(path.join(app, "edge-to-edge.gradle"), gradleScript(helperClass));
      const dir = path.join(app, "src/main/java", ...pkg.split("."));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${HELPER}.java`), helperJava(pkg));
      return mod;
    },
  ]);

  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes("edge-to-edge.gradle")) {
      mod.modResults.contents += '\napply from: "edge-to-edge.gradle"\n';
    }
    return mod;
  });
};
