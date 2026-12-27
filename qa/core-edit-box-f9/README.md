# Edit Box F9 native regression

Run from the repository root:

    npm run build
    node qa/core-edit-box-f9/guard.mjs

Requires the normal Blender backend (BLENDER_BIN may select a binary). The script
creates a fresh native project and temporary workspace; it never uses a user's
existing file. Tests new independent Edit Box F9 replay refusal, older persisted
width/depth/height metadata without the explicit flag (simulated only in the
temporary journal after stopping the server), and normal fixed-size Edit Cube F9.
Each case checks revision/archive preservation and native Undo byte equality.
The temporary workspace path is printed for inspection; no binary fixtures or
logs need to be checked in.
