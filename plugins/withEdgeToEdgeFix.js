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

const MARKER = "// edge-to-edge-fix";

/**
 * Va dentro de app/build.gradle (no en un script aparte con "apply from": ese no ve las clases del plugin de Android).
 * Por eso no hay imports: todos los nombres van completos.
 */
const gradleCode = (helperClass) => `
${MARKER}: generado por plugins/withEdgeToEdgeFix.js, ver la explicación allí.
abstract class EdgeToEdgeFix implements com.android.build.api.instrumentation.AsmClassVisitorFactory<com.android.build.api.instrumentation.InstrumentationParameters.None> {
  static final List<String> SKIP = [
    "com.google.android.gms.", "com.google.android.ump.", "com.android.billingclient.", "com.google.ads.",
    "${helperClass.replace(/\//g, ".")}",
  ]

  @Override
  org.objectweb.asm.ClassVisitor createClassVisitor(com.android.build.api.instrumentation.ClassContext classContext, org.objectweb.asm.ClassVisitor next) {
    return new EdgeToEdgeClassVisitor(next)
  }

  @Override
  boolean isInstrumentable(com.android.build.api.instrumentation.ClassData classData) {
    return !SKIP.any { classData.className.startsWith(it) }
  }
}

class EdgeToEdgeClassVisitor extends org.objectweb.asm.ClassVisitor {
  EdgeToEdgeClassVisitor(org.objectweb.asm.ClassVisitor next) { super(org.objectweb.asm.Opcodes.ASM9, next) }

  @Override
  org.objectweb.asm.MethodVisitor visitMethod(int access, String name, String descriptor, String signature, String[] exceptions) {
    return new EdgeToEdgeMethodVisitor(super.visitMethod(access, name, descriptor, signature, exceptions))
  }
}

class EdgeToEdgeMethodVisitor extends org.objectweb.asm.MethodVisitor {
  EdgeToEdgeMethodVisitor(org.objectweb.asm.MethodVisitor next) { super(org.objectweb.asm.Opcodes.ASM9, next) }

  @Override
  void visitMethodInsn(int opcode, String owner, String name, String descriptor, boolean isInterface) {
    if (opcode == org.objectweb.asm.Opcodes.INVOKEVIRTUAL && owner == "android/view/Window" && descriptor == "(I)V"
        && (name == "setStatusBarColor" || name == "setNavigationBarColor")) {
      // Saca de la pila la ventana y el color: la llamada desaparece sin cambiar nada más.
      super.visitInsn(org.objectweb.asm.Opcodes.POP2)
      return
    }
    super.visitMethodInsn(opcode, owner, name, descriptor, isInterface)
  }

  @Override
  void visitFieldInsn(int opcode, String owner, String name, String descriptor) {
    if (opcode == org.objectweb.asm.Opcodes.PUTFIELD && owner == "android/view/WindowManager\\$LayoutParams" && name == "layoutInDisplayCutoutMode") {
      super.visitMethodInsn(org.objectweb.asm.Opcodes.INVOKESTATIC, "${helperClass}", "set", "(Landroid/view/WindowManager\\$LayoutParams;I)V", false)
      return
    }
    super.visitFieldInsn(opcode, owner, name, descriptor)
  }
}

androidComponents {
  onVariants(selector().all(), { variant ->
    variant.instrumentation.transformClassesWith(EdgeToEdgeFix, com.android.build.api.instrumentation.InstrumentationScope.ALL) {}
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
      const dir = path.join(app, "src/main/java", ...pkg.split("."));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${HELPER}.java`), helperJava(pkg));
      return mod;
    },
  ]);

  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes(MARKER)) mod.modResults.contents += gradleCode(helperClass);
    return mod;
  });
};
