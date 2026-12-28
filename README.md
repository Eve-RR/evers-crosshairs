# Ever's Crosshairs

A PAYDAY 3 mod for editing your crosshair while you play.

Press **F7** in the shooting range or a heist to adjust the bars, dot and gap on the HUD. Open **Mod Settings → Ever's Crosshairs** to preview the design, pick a color or paste a hex value. The bar and dot each have their own opacity. For a dot-only crosshair, set bar opacity to zero.

## Using a packaged build

1. Install [PAYDAY 3 Mod Loader (PDML)](https://modworkshop.net/mod/59255).
2. Extract the complete forged EversCrosshairs folder into the game's `PAYDAY3/Mods/` directory. Check that the descriptor is at `PAYDAY3/Mods/EversCrosshairs/EversCrosshairs.uplugin`.
3. Enable the mod in PDML, then turn on **Use saved crosshair in heists** and **Show crosshair** in the mod settings.

Turn off **Weapon spread** to control the center gap manually. With spread enabled the preview shows a static reference and the weapon controls the actual gap in game. F7 leaves the heist running.

Open the generated `Tools/START-HERE.html` in your browser. The tests simulate graph logic and check the guide and clipboard data. Compile and verify the actual assets in the editor and in game separately.