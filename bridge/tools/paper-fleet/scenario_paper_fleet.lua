-- Name: Paper Fleet
-- Description: Hail Rook within 90 seconds. Decide whether to reveal the passenger list, then protect Lark until its jump drive charges.
-- Type: Mission
-- Setting[Patrol]: Who decides if Rook is bluffing, only when challenged?
-- Patrol[Scripted|Default]: Use the author's fixed response.
-- Patrol[Human GM]: Give the GM two buttons and 15 seconds to choose.
-- Patrol[Ask AI]: Request a single decision on a compatible host. Otherwise use the scripted response.

-- The host extension is optional. There is no background AI loop.
local fallback = "bluff"
local patrolSize = 1
local chargeTime = 60
local player, lark, rook
local closeVote
local phase, timer, result = "hail", 90, nil

local function log(text)
    if player:isValid() then player:addToShipLog(text, "Cyan") end
end

local function resolve(choice)
    if phase ~= "waiting" or not player:isValid() or not lark:isValid() then return end
    if choice ~= "backup" and choice ~= "bluff" then choice = fallback end
    phase, timer, result = "escort", chargeTime, choice
    if closeVote then closeVote() end
    if rook:isValid() then rook:orderFlyTowardsBlind(18000, -12000) end
    if choice == "backup" then
        local x, y = lark:getPosition()
        for i = 1, patrolSize do
            local offset = i == 1 and 2100 or -4200
            CpuShip():setTemplate("Phobos T3"):setFaction("Kraylor")
                :setCallSign("Spike-" .. i):setScanned(true)
                :setPosition(x + offset, y - 1000):orderAttack(lark)
        end
        log("Weapons lock on Lark! Intercept the patrol.")
    else
        log("Science found the same engine signature on every channel. Rook was bluffing.")
    end
    log("Lark needs " .. chargeTime .. " seconds to jump. Keep both ships alive.")
end

local function challenge()
    if phase ~= "hail" then return end
    phase, timer = "waiting", 6
    setCommsMessage("Then listen to the next transmission.")
    local mode = getScenarioSetting("Patrol")
    if mode == "Human GM" then
        timer = 15
        closeVote = function()
            removeGMFunction("Rook is bluffing")
            removeGMFunction("Send the patrol")
            closeVote = nil
        end
        addGMFunction("Rook is bluffing", function() resolve("bluff") end)
        addGMFunction("Send the patrol", function() resolve("backup") end)
        addGMMessage("The crew called Rook's bluff. Decide within 15 seconds.")
        return
    end
    -- The optional bridge decision is bounded by the same Lua fallback.
    if mode == "Ask AI" and type(EEAI) == "table" and type(EEAI.choose) == "function" then
        EEAI.choose({
            id = "rook_patrol",
            question = "Is Rook bluffing about the patrol? Preserve the risk of failure.",
            options = {"bluff", "backup"},
            context = {crew = "refused the manifest", patrolSize = patrolSize,
                       escortHull = player:getHull(), freighterHull = lark:getHull()},
            fallback = fallback, timeout = 6
        }, resolve)
        return
    end
    resolve(fallback)
end

local function hail()
    if phase ~= "hail" then
        setCommsMessage("You have my answer.")
        return true
    end
    setCommsMessage("The list, or my patrol fires.")
    addCommsReply("Transmit the manifest", function()
        if phase ~= "hail" then return end
        phase, timer, result = "escort", chargeTime, "manifest"
        setCommsMessage("Manifest received. Your convoy may pass.")
        if rook:isValid() then rook:orderFlyTowardsBlind(18000, -12000) end
        log("Rook has the passenger names. Guard Lark for " .. chargeTime .. " seconds.")
    end)
    addCommsReply("Call the bluff", challenge)
    return true
end

function init()
    player = PlayerSpaceship():setTemplate("Atlantis"):setFaction("Human Navy")
        :setPosition(0, 0):setHeading(0):setCallSign("Meridian")
    allowNewPlayerShips(false)
    lark = CpuShip():setTemplate("Personnel Freighter 2"):setFaction("Human Navy")
        :setPosition(0, -1100):setCallSign("Lark"):setScanned(true):orderIdle()
        :setHull(40):setShieldsMax(10, 10):setShields(10, 10)
    rook = CpuShip():setTemplate("Adder MK5"):setFaction("Independent")
        :setPosition(3300, -2100):setCallSign("Rook"):setScanned(true):orderIdle()
        :setCommsScript(""):setCommsFunction(hail)
    log("Comms, hail Rook within 90 seconds. Lark is damaged. Its passengers are refugees. Keep their names private if you can.")
end

function update(delta)
    if delta <= 0 or phase == "done" then return end
    local before = timer
    timer = timer - delta
    local loss
    if not lark:isValid() then loss = "Lark was destroyed."
    elseif not player:isValid() then loss = "Meridian was destroyed."
    elseif phase == "hail" and (not rook:isValid() or timer <= 0) then
        loss = "The convoy missed its escape window."
    end
    if loss then
        phase = "done"
        if closeVote then closeVote() end
        globalMessage(loss)
        victory("Kraylor")
    elseif phase == "waiting" and timer <= 0 then
        resolve(fallback)
    elseif phase == "escort" and timer <= 0 then
        phase = "done"
        if result == "manifest" then
            globalMessage("Lark escaped. Rook now knows every passenger's name.")
        else
            globalMessage("Lark escaped. The passenger list stayed sealed.")
        end
        victory("Human Navy")
    elseif phase == "escort" and before > 15 and timer <= 15 then
        log("Lark jumps in 15 seconds.")
    end
end
