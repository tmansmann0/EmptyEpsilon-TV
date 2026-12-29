# Shield and explosion styles in Lua missions

EmptyEpsilon TV supports an independent shield graphic and explosion graphic on each ship or station. The settings are visual only, so weapon damage, shielding, cooldowns, power, and collision behavior remain governed by the mission and simulation.

## Try the effects

Open [Starboard Light](https://tmansmann0.github.io/EmptyEpsilon-TV/tv/?mission=starboard-light) or select it under **EmptyEpsilon TV** in **Play → More missions**. Keep the TV facing forward. The three ships ahead use Ion Ripple, Amber Lattice and Mottled Light from left to right. Each 20-second pass includes a bow hit, three hits along the starboard wall and two explosions.

Open **Mission GM controls** to change the wall or pause the pattern cycle. Choosing a different shield in **Settings → Shields & explosions** also holds that pattern until the GM resumes the cycle. The [Lua source](../examples/scenario_starboard_light.lua) shows how to script the sequence.

## Available styles

| Effect | Lua ID | Appearance |
| --- | --- | --- |
| Shield | `mottled` | Green mottled light that warms as the shield weakens |
| Shield | `ion` | Blue ripples that fade through ice and gold to red |
| Shield | `lattice` | Amber cells that warm to orange and red |
| Explosion | `combustion` | Hot combustion and debris |
| Explosion | `plasma` | Ionized plasma |

By default player ships use `mottled`. NPC ships and stations choose between `ion` and `lattice`, and ship explosions choose between `combustion` and `plasma`. Automatic choices are deterministic for each entity and independent of Lua's random number stream. Electric explosion effects and EMP detonations default to `plasma`.

## Change a ship during play

- On the captain’s device, open **Settings → Shields & explosions**. The TV and its admin can also open **Admin → Shields & explosions** for the ship on the main screen.
- Pick a shield and a destruction effect separately. A change appears on the next hit, shield movement or destruction. Choosing a style never fires a weapon or toggles a shield.
- Use **Auto** on either row to clear that override, including a choice the mission set. The highlighted picture shows the resolved style.
- For a Lua mission, open **Mission GM controls → Sector map**, select a ship, station or group of them and choose **Edit**. Set **Shield** or **Explosion**, then **Apply**. **Keep each** leaves that property alone across a group.

The forward window and side windows show the same pattern across their entire glass. The exterior effect follows the hull and faces the impact. The color strip under each shield runs from full charge on the left to critical on the right. A hit reflects the charge remaining in the struck bank. Lowering the shield adds an amber glow even at full strength.

## Set a style on an entity

`PlayerSpaceship()`, `CpuShip()` and `SpaceStation()` support the chainable setters `setShieldStyle(id)` and `setExplosionStyle(id)`. Their corresponding getters return the resolved style IDs, including automatic choices. The strings are case sensitive. Use `"auto"` to clear an override and restore the automatic choice.

```lua
function init()
    ship = PlayerSpaceship():setTemplate("Atlantis")
        :setShieldStyle("mottled")
        :setExplosionStyle("combustion")

    guard = CpuShip():setTemplate("MT52 Hornet")
        :setFaction("Kraylor")
        :setPosition(2500, 0)
        :setShieldStyle("lattice")
        :setExplosionStyle("plasma")

    base = SpaceStation():setTemplate("Small Station")
        :setPosition(-4000, 0)
        :setShieldStyle("ion")

    addGMFunction("Automatic guard shield", function()
        if guard:isValid() then guard:setShieldStyle("auto") end
    end)
end
```

The current settings belong to the ship, persist through crew transfers and saved sessions, and are shared by every observer. Starting a new mission returns to its authored and automatic choices.

## Independent explosion effects

`ExplosionEffect()` and `ElectricExplosionEffect()` are chainable visual entities and also support `setExplosionStyle(id)` and `getExplosionStyle()`. Their position, size and lifetime remain independent of the effect style. For example, the following creates a plasma flash at a specified location.

```lua
ExplosionEffect():setPosition(5000, -1200)
    :setSize(450)
    :setExplosionStyle("plasma")
```

When a vessel is destroyed by combat or by `ship:explode()`, its resolved explosion style is attached to the blast so observers still see that style after the ship disappears. A shield impact event carries the shield style and the struck sector's remaining charge. Recorded impact and destruction events preserve those choices during replay.

These graphics and methods are extensions for EmptyEpsilon TV's Lua compatibility layer. A mission intended to run in the upstream native game as well should conditionally use these extension methods when available.
