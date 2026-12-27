-- Name: Docked at Lantern Quay
-- Description: Start parked inside Lantern Quay. Watch the flight line, queue accidents from the GM panel and follow them on Deck, or launch from Helm and fly back to the approach waypoint.
-- Type: Training
-- Setting[Ship]: Choose your starting ship. The station assigns a berth that fits the hull.
-- Ship[MP52 Hornet|Default]: 60 m starfighter with a low view across the apron.
-- Ship[ZX-Lindworm]: 60 m starfighter with a wider cockpit.
-- Ship[Player Fighter]: 130 m fighter with a higher view of the flight line.
-- Ship[Flavia P.Falcon]: 160 m frigate with warp drive.
-- Ship[Repulse]: 160 m frigate with jump drive.
-- Ship[Hathcock]: 178 m frigate with a long-range beam.
-- Ship[Piranha]: 178 m frigate with a jump drive and mine tubes.
-- Ship[Crucible]: 180 m missile corvette.
-- Ship[Maverick]: 180 m beam corvette.
-- Ship[Nautilus]: 180 m minelayer.
-- Ship[Phobos M3P]: 204 m frigate with a view over the larger berths.
-- Ship[Player Missile Cr.]: 240 m missile cruiser.
-- Ship[Striker]: 280 m starfighter in a heavy berth.

function init()
    local pilot = PlayerSpaceship():setTemplate(getScenarioSetting("Ship"))
        :setFaction("Independent"):setCallSign("Skylark")
    local port = SpaceStation():setTemplate("Huge Station"):setFaction("Independent")
        :setCallSign("Lantern Quay"):setPosition(0, 0):setHeading(0):setHangar("orbital")
    port:setHangarCrew({
        species = {"human", "arlenian", "exuari", "skandar", "ghost", "ktlitan", "osari", "kraylor"},
        staff = {"human", "kraylor", "skandar", "ktlitan", "osari"},
        robots = {"sweeper", "loader", "escort", "tug", "attendant"}
    })
    -- Buttons belong to this test mission. Other docks keep their normal
    -- odds unless their own script requests an event.
    local function button(label, action)
        addGMFunction(label, function()
            if port:isValid() then
                addGMMessage(action())
            else
                addGMMessage("Lantern Quay is no longer available.")
            end
        end)
    end
    local function queue(label, kind)
        button("Queue "..label, function() return port:queueHangarEvent(kind) end)
    end
    queue("ship crash", "crash")
    queue("thruster failure", "thruster")
    queue("truck rollover", "rollover")
    queue("tractor catch", "catch")
    queue("wall strike", "strike")
    queue("ferry collision", "graze")
    button("Event queue", function() return port:getHangarEventQueue() end)
    button("Clear pending", function() return port:clearHangarEvents() end)

    pilot:parkInHangar(port)
    pilot:addWaypoint(port:getHangarApproach())
    pilot:addToShipLog("Welcome to Lantern Quay. Try Deck, Concourse or Workshop on the main screen. Launch from Helm when ready. Waypoint 1 marks the return approach.", "Cyan")

    Planet():setPosition(-6300, -18100):setDistanceFromMovementPlane(-5350)
        :setPlanetRadius(7000):setPlanetSurfaceTexture("planets/planet-2.png")
        :setPlanetAtmosphereTexture("planets/atmosphere.png")
        :setPlanetAtmosphereColor(.39, .62, .94):setAxialRotationTime(1200)
end

function update(delta) end
