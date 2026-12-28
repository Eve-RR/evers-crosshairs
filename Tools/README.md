## F7 layout

The reusable row has a 160-unit label column, a 152-unit control column and a 78-unit value column. Two 72-unit buttons with an 8-unit gap take the same space as one slider. Close spans the full content width. Sizes and vertical alignment are set on each Horizontal Box slot at runtime. The Designer shows all five children until a row is assigned its function.

Drag to preview a numerical value on the HUD with the profile and crosshair enabled. Release to save a changed value. Closing F7 during an observed drag cancels that pending change. Buttons still toggle Boolean values or cycle colors. Center gap reads Auto while the weapon controls spread. Turning spread off restores manual gap control. The old capture button and its write path are removed.

F7 requests Game and UI input and suppresses movement and camera look while open. Gameplay continues and unhandled inputs can still reach the game. Use the range for testing. Close F7 before using Esc and other overlays. The actor attempts to restore normal cursor and input behavior on close. Turning the profile off or leaving a heist restores the original settings snapshot if the underlying game settings object remains available.

## Esc and main menu settings

Open the mod's tab, then select any row. The preview appears throughout the category, including when the color controls are hidden. The navigation tab still opens the mod. The group heading ignores presses, its arrow is hidden, and the controls underneath stay interactive. These changes are scoped to the mod's settings screen at runtime.

The native preview uses a separate WBP_UI_Widget_CrosshairVisuals at normal scale. With fixed gap it follows the current dimensions. With weapon spread enabled it shows a static reference. A previously saved spread reference remains readable, otherwise the preview uses an example gap of two layout units. The actual weapon still determines the live spread during gameplay. The optional flat preview uses regular UMG images and can look different.

The preview reads the right column once when its layout becomes available. It reserves 184 layout units above the standard controls for a 304 × 164 card. Selecting another row changes the color tools while keeping the card in place. Leaving the category or destroying the widget restores the previous padding. After changing UI scale or resolution, reopen the category to measure the new position.

### Color controls

The Bar color and Dot color rows show the color name, an editable hex value and a compact swatch. The mod hides only the separate paste button. Your installed PDML version determines the accepted hex format. Select a row to activate the eight swatches under the preview, or use the native hue, saturation and value sliders for a custom color. The available presets are White, Blue, Green, Lime, Orange, Red, Pink and Violet. The color values and ordering are unchanged. Other colors display Custom. The separate opacity sliders control the final bar and dot alpha.

## Troubleshooting

| Observation | What to check |
| --- | --- |
| Unreal skipped nodes | Select all nodes in the affected EventGraph, copy, and run step 4 of the guide. Inspect the first compiler error and the required event wires. |
| F7 value is between the buttons | Move ECValue after ECMore in the Horizontal Box. Compile and save the widget and heist actor, then reforge. |
| F7 controls are uneven | Verify the Horizontal Box has five direct children. Check Horizontal Alignment is Fill and no extra Size Box or render transform is present. Check Slot as Horizontal Box Slot and Set Size nodes survived the paste. |
| Capture button is still visible | Remove the actual ECSample Designer button, replace the actor implementation, save and check for a duplicate installed build. |
| Preview never appears | Confirm the real Construct and Tick overrides and Auto tick frequency. Keep the v0.4.0 actor timings and host. Preview changes go into WBP_EversPreview. |
| Card overlaps Hue or padding remains | Verify ECDockSlot and ECOriginalPadding, the Slot as Overlay Slot and Set Padding nodes, and the Destruct wire. The alternate position is used if the PDML hierarchy differs. |
| Color or header styling is missing | Verify the PDML settings group and color row classes exist in your kit. The graph checks the attached settings group and the existing English labels Bar color and Dot color before restyling those rows. A customized layout or translated label can trigger the original controls. |
| Hex field missing | Verify the Set Visibility node targeting ETB_Hex is Visible and Button_Paste is Collapsed. Confirm you replaced the preview graph, saved and installed the new build. |
| Swatches ignore clicks | Focus a Bar color or Dot color row. Confirm ECCanvas is Not Hit-Testable (Self Only) and ECChip1 through ECChip8 are regular visible Button variables. |

## References

- [PDML settings](https://payday3-modding.github.io/Documentation/payday3-modding/pdml/settings.html)
- [PDML settings widget sources](https://github.com/PAYDAY3-Modding/PD3-Modkit/tree/f87a338b385f4b7bd563e2c4c20980056e66108d/Mods/PDML/Content/Blueprints/Settings)
- [Installing and testing the forged plugin](https://payday3-modding.github.io/Documentation/payday3-modding/getting-started/install-test.html)
