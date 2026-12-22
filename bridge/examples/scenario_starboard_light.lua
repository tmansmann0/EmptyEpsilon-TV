-- Name: Starboard Light
-- Description: Watch three ships take hits, then compare two explosions. The drill repeats every 20 seconds. Keep the main view facing forward and watch the starboard windows light up from bow to stern.
--- Choose a different shield in Settings to hold that pattern. Mission GM controls can restart the cycle or send hits to a different wall.
-- Type: Training

-- Standalone EmptyEpsilon TV visual drill. Uses the per-ship style extensions.
-- No mission assets, external services or add-on modules required.
local patterns = {"ion", "lattice", "mottled"}
local calls = {"Ripple", "Lattice", "Mottle"}
local ranges = {
    Starboard = {55, 90, 125},
    Port = {-125, -90, -55},
    Aft = {153, 180, 207},
    Forward = {-35, 0, 35}
}
local bridge, targets, current, selected, phase, elapsed
local cycle, side = true, "Starboard"
local times = {1.0, 3.0, 4.6, 6.2, 7.8, 9.4, 11.0, 12.6, 14.4, 16.0, 17.1, 20.0}

local function target(i)
    local n = i - 2
    return CpuShip():setTemplate("Battlestation"):setFaction("Human Navy")
        :setPosition(n * 2460 - 65, -5000):setHeading(90 + n * 23)
        :setCallSign(calls[i]):orderIdle():setScanned(true)
        :setShieldsMax(100):setShields(100):setShieldsActive(false)
        :setShieldStyle(patterns[i]):setExplosionStyle(i == 1 and "combustion" or "plasma")
end

local function startPass()
    phase, elapsed = 1, 0
    if cycle then
        current = current % 3 + 1
        bridge:setShieldStyle(patterns[current])
    end
    selected = bridge:getShieldStyle()
    bridge:setShieldsActive(false):setShields(100,100):setEnergy(900)
    for i=1,3 do
        if not targets[i] or not targets[i]:isValid() then targets[i]=target(i) end
        targets[i]:setShields(100):setShieldsActive(false)
    end
end

-- The pulse bearing is relative to the bow. Heading zero points along negative Y.
local function pulse(ship, bearing, charge)
    if not ship:isValid() then return end
    local angle = math.rad(ship:getHeading() + bearing)
    local x,y = ship:getPosition()
    ship:setShieldsActive(true):setShields(charge+8,charge+8)
    ship:takeDamage(8,"kinetic",x+3000*math.sin(angle),y-3000*math.cos(angle))
end

local function burst(ship)
    if not ship:isValid() then return end
    local x,y = ship:getPosition()
    ExplosionEffect():setPosition(x,y):setSize(790):setExplosionStyle(ship:getExplosionStyle())
    ship:destroy()
end

function init()
    bridge=PlayerSpaceship():setTemplate("Atlantis"):setFaction("Human Navy")
        :setPosition(0,0):setHeading(0):setCallSign("Prism"):setCanBeDestroyed(false)
        :setImpulseMaxSpeed(0):setRotationMaxSpeed(0):setShieldsMax(100,100)
    current,targets=0,{}
    startPass()
    for _,wall in ipairs({"Starboard","Port","Aft","Forward"}) do
        local chosen=wall
        addGMFunction("Test "..wall.." windows",function()
            side=chosen
            addGMMessage("Window hits now target the "..string.lower(side).." side.")
        end)
    end
    addGMFunction("Keep current shield pattern",function() cycle=false end)
    addGMFunction("Cycle all three patterns",function() cycle=true end)
    bridge:addToShipLog("Range ready. Three targets ahead carry ion, amber and mottled shields from left to right. Watch for three hits across the starboard wall. Each pass lasts 20 seconds.","Cyan")
end

function update(dt)
    if dt<=0 or not bridge:isValid() then return end
    if bridge:getShieldStyle()~=selected then
        cycle=false
        selected=bridge:getShieldStyle()
    end
    elapsed=elapsed+dt
    if elapsed<times[phase] then return end
    local cue=phase
    phase=phase+1
    if cue==1 or cue==9 then
        bridge:setShieldsActive(cue==1)
        for i=1,3 do
            if targets[i]:isValid() then targets[i]:setShieldsActive(cue==1) end
        end
    elseif cue==2 or cue==7 or cue==8 then
        local charge=cue==2 and 89 or cue==7 and 27 or 5
        for i=1,3 do pulse(targets[i], 55, charge) end
    elseif cue==3 then
        pulse(bridge,0,90)
    elseif cue>=4 and cue<=6 then
        pulse(bridge,ranges[side][cue-3],85)
    elseif cue==10 then
        burst(targets[1])
    elseif cue==11 then
        burst(targets[3])
    elseif cue==12 then
        startPass()
    end
end
