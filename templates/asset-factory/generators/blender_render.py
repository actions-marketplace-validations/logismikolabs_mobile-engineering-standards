"""Scripted Blender render for sprite and icon source art.

Run inside Blender: blender -b scene.blend --python blender_render.py -- --out icon.png
or adapt the scene setup below to the project asset. Rendering settings are
fixed in code so regeneration is reviewable: same scene, same output.
This is a factory tool only; Blender never ships in the mobile app.
"""
import sys


def main() -> int:
    argv = sys.argv
    args = argv[argv.index("--") + 1:] if "--" in argv else []
    out = args[args.index("--out") + 1] if "--out" in args else "render.png"

    try:
        import bpy
    except ImportError:
        print("This script must run inside Blender (blender -b ... --python ...).", file=sys.stderr)
        return 2

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.film_transparent = True
    scene.render.filepath = out
    scene.render.image_settings.file_format = "PNG"

    # Fixed camera and light rigs belong in the .blend source, kept next to
    # this script in the project. Rebuild the rig from code when the source
    # scene is procedural rather than authored.
    bpy.ops.render.render(write_still=True)
    print(f"rendered {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
