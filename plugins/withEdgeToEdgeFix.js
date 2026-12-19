const fs = require("fs");
const path = require("path");
const { withAndroidStyles, withAppBuildGradle, withDangerousMod } = require("expo/config-plugins");

/**
 * Google Play avisa de "APIs obsoletas para la vista de extremo a extremo" (Android 15) porque React Native, Expo y
 * androidx todavía llaman a Window.setStatusBarColor / setNavigationBarColor y fijan
 * layoutInDisplayCutoutMode = DEFAULT / SHORT_EDGES (solo en Android antiguos, pero Play lo detecta igual).
 *
 * Este plugin añade al compilar un paso que reescribe esas llamadas en el bytecode:
 *  - setStatusBarColor / setNavigationBarColor: se quitan (el juego oculta las barras y dibuja de borde a borde).
 *  - layoutInDisplayCutoutMode: pasa por CutoutCompat, que no escribe nada. Play marcaba como SHORT_EDGES cualquier
 *    escritura de ese campo, incluso la de CutoutCompat con ALWAYS (D8 la movía a una clase sintética). El modo ALWAYS
 *    lo fija ahora el tema (android:windowLayoutInDisplayCutoutMode, solo Android 11+), sin código.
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

import android.view.WindowManager;

/**
 * Sustituye a "layoutInDisplayCutoutMode = ..." en las librerías y no escribe nada: el modo lo pone el tema
 * (ALWAYS en Android 11+). Así ningún código de la app toca ese campo y Play no ve valores obsoletos.
 */
public final class ${HELPER} {
  private ${HELPER}() {}

  public static void set(WindowManager.LayoutParams params, int requested) {}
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

  // De borde a borde también en la zona de la cámara, desde el tema (el valor "always" existe desde Android 11).
  config = withAndroidStyles(config, (mod) => {
    const theme = mod.modResults.resources.style?.find((s) => s.$.name === "AppTheme");
    if (theme) {
      const name = "android:windowLayoutInDisplayCutoutMode";
      theme.item = (theme.item ?? []).filter((i) => i.$.name !== name);
      theme.item.push({ _: "always", $: { name, "tools:targetApi": "30" } });
    }
    return mod;
  });

  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes(MARKER)) mod.modResults.contents += gradleCode(helperClass);
    return mod;
  });
};
