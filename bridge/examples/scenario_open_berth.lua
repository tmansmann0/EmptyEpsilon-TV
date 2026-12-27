-- Name: Open Berth
-- Description: Fly an automated arrival at Lantern Quay or launch a fighter from the carrier Halcyon. Try Deck, Concourse and Workshop on the main screen once docked. Launch from Helm and request docking again to meet the next shift.
-- Type: Training
-- Setting[Location]: Choose a starting ship and berth.
-- Location[Orbital|Default]: Arrive at Lantern Quay.
-- Location[Carrier]: Two player fighters aboard a third playable ship.
-- Setting[Ship]: Choose Skylark’s hull. Smaller craft give the best view of activity on the flight line.
-- Ship[Standard|Default]: Phobos M3P at Lantern Quay or Striker aboard Halcyon.
-- Ship[Hornet]: MP52 Hornet. A small fighter with a low flight deck view.
-- Ship[Lindworm]: ZX-Lindworm. A light fighter with a broader cockpit.
-- Ship[Fighter]: Player Fighter. A medium ship with a 130 m wingspan.
-- Setting[Bay]: First berth at the port. If the hull will not fit, traffic control picks a suitable alternative.
-- Bay[Auto|Default]: Different parts of the flight line on each visit.
-- Bay[1]: Heavy. Central engineering.
-- Bay[2]: Heavy. West freight pier.
-- Bay[3]: Heavy. East service yard.
-- Bay[4]: Medium. Central terminal.
-- Bay[5]: Medium. West terminal.
-- Bay[6]: Medium. East terminal.
-- Bay[7]: Light. Central hotel.
-- Bay[8]: Light. West apron.
-- Bay[9]: Light. East apron.
-- Bay[10]: Light. Central apron.
-- Bay[11]: Light. West interchange.
-- Bay[12]: Light. East interchange.
-- Setting[Traffic]: Choose who flies through the field. Transit and Parked add no contacts.
-- Traffic[Transit|Default]: Visiting ships arrive and warp away after their stay.
-- Traffic[Parked]: Ships stay on the outer pads.
-- Traffic[Scheduled]: A real NPC courier flies between here and the relay point.
-- Traffic[Autonomous]: Real NPC pilots plan their own excursions.
-- Setting[Field]: How should the containment field admit each ship?
-- Field[Phase|Default]: Energy flows around the hull as it passes through.
-- Field[Split]: Two curtains part sideways down the assigned lane.
-- Field[Cascade]: Strips retract into the overhead and floor emitters.
-- Field[Cells]: Hexagonal sections disengage and recombine.
-- Field[Ripple]: Two concentric rings follow the hull through the field.
-- Field[Curtain]: A vertical ribbon of light spreads to either side.
-- Field[Glint]: A short flash traces the crossing.
-- Setting[Shift]: Choose who runs the port.
-- Shift[Local|Default]: Independent stevedores or a Human Navy flight crew.
-- Shift[Skandar]: A four-armed delegation with a robot escort.
-- Shift[Hive]: Ktlitan freight crews and their machines.
-- Shift[Ghosts]: Ghosts on the maintenance shift.
-- Shift[Mixed]: All eight species and five service robots.

-- EmptyEpsilon TV. Call setHangar once on each host after choosing its
-- template. Omit setHangarTraffic to keep ambient transit and leave
-- mission object counts, sensors, collision and AI completely unchanged.
local pilot, home, wing
local carrier, faction

local function traffic()
    local mode=getScenarioSetting("Traffic")
    if mode=="Transit" then
        -- Shorter layovers in this training loop. Regular transits stay 9–29 s.
        home:setHangarTraffic("transit",{stay={6,12},gap={2,6}})
    elseif mode=="Parked" then
        home:setHangarTraffic("parked")
    elseif mode=="Scheduled" then
        home:setHangarTraffic("scheduled")
        local courier=CpuShip():setTemplate(carrier and "Adv. Striker" or "Goods Freighter 1")
            :setFaction(faction):setCallSign("Courier 17"):parkInHangar(home)
        home:scheduleHangarShip(courier,{
            {dock=home,stay={4,9}},
            {x=carrier and 700 or -600,y=-5000,stay={3,7}}
        })
    elseif mode=="Autonomous" then
        home:setHangarTraffic("autonomous",{count=carrier and 1 or 2,stay={8,24}})
    end
end

function init()
    carrier=getScenarioSetting("Location")=="Carrier"
    local shift=getScenarioSetting("Shift")
    faction=carrier and "Human Navy" or "Independent"
    if shift=="Hive" then faction="Ktlitans" end
    if shift=="Ghosts" then faction="Ghosts" end

    local selected=getScenarioSetting("Ship")
    local hull=carrier and "Striker" or "Phobos M3P"
    if selected=="Hornet" then hull="MP52 Hornet" end
    if selected=="Lindworm" then hull="ZX-Lindworm" end
    if selected=="Fighter" then hull="Player Fighter" end
    pilot=PlayerSpaceship():setTemplate(hull)
        :setFaction(faction):setCallSign("Skylark"):setPosition(140,-4480):setHeading(180)
    if carrier then
        home=PlayerSpaceship():setTemplate("Benedict"):setFaction(faction)
            :setPosition(0,0):setHeading(0):setCallSign("Halcyon"):setHangar("carrier")
    else
        home=SpaceStation():setTemplate("Huge Station"):setFaction(faction)
            :setPosition(0,0):setHeading(0):setCallSign("Lantern Quay"):setHangar("orbital")
    end
    home:setHangarField(string.lower(getScenarioSetting("Field")))
    if shift=="Skandar" then
        home:setHangarCrew({faction="independent",activity="reception",
            actors={{character="juggler",action="juggle"},{species="skandar",action="greet"},
                {species="osari",action="inspect"},{species="skandar",action="haul"},
                {species="human",action="guide"}},robots={"escort","attendant"}})
    elseif shift=="Ghosts" then
        home:setHangarCrew({activity="maintenance",actors={
            {species="ghost",action="guide"},{species="ghost",action="repair"},
            {species="ghost",action="inspect"},{species="ghost",form="floating",action="walk"},
            {species="ghost",form="floating"}}})
    elseif shift=="Mixed" then
        home:setHangarCrew({activity="inspection",
            species={"human","arlenian","exuari","skandar","ghost","ktlitan","osari","kraylor"},
            staff={"human","kraylor","skandar","ktlitan","osari"},
            robots={"sweeper","loader","escort","tug","attendant"}})
    end
    pilot:addWaypoint(home:getHangarApproach())
    local requested=tonumber(getScenarioSetting("Bay"))
    local selectedBay
    for _,n in ipairs(pilot:getFreeHangarBays(home)) do
        if n==requested then selectedBay=n end
    end
    if requested and not selectedBay then
        pilot:addToShipLog("Traffic control assigned a different stand to fit this hull.","Yellow")
    end
    if carrier then
        pilot:parkInHangar(home,selectedBay)
        local otherRail=(pilot:getHangarBay()-1)%3==1 and 7 or 8
        wing=PlayerSpaceship():setTemplate("MP52 Hornet"):setFaction(faction)
            :setCallSign("Merlin"):parkInHangar(home,otherRail)
        home:addToShipLog("Two fighters ready. Select Deck from Main Screen to watch them launch. Crews can fly Skylark or Merlin independently from Helm.","Cyan")
        wing:addToShipLog("Use Launch at Helm to leave Halcyon. Request docking from ahead of the bow.","Cyan")
    else
        pilot:commandDock(home,selectedBay)
    end
    traffic()
    Planet():setPosition(-6300,-18100):setDistanceFromMovementPlane(-5350)
        :setPlanetRadius(7000):setPlanetSurfaceTexture("planets/planet-2.png")
        :setPlanetAtmosphereTexture("planets/atmosphere.png")
        :setPlanetAtmosphereColor(.39,.62,.94):setAxialRotationTime(1200)
    pilot:addToShipLog("Welcome to "..home:getCallSign()..". From Main Screen, try Deck for the welcome party, Concourse for flight control and the night counter, or Workshop for repairs. Helm controls launch. The waypoint marks the original approach.","Cyan")
    addGMFunction("Launch Skylark",function()
        if pilot:isValid() then pilot:commandUndock() end
    end)
    addGMFunction("Request approach",function()
        if pilot:isValid() and home:isValid() and pilot:canEnterHangar(home) then
            pilot:commandDock(home)
        else
            addGMMessage("Fly ahead of the bow on impulse, near the approach waypoint.")
        end
    end)
    addGMFunction("Abort approach",function()
        if pilot:isValid() then pilot:commandAbortDock() end
    end)
end

function update(delta) end
