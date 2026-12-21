-- Name: Continuous Battlefield
-- Description: 1,000 ships hold a contested line. Both sides replace losses until the reserves stand down.
--- Launch an Atlantis and steer toward 180 degrees. The GM can check the casualty count or recall the reserves.
-- Type: Development
-- Setting[Reserves]: How long should both fleets replace casualties?
-- Reserves[2 minutes]: Short performance check.
-- Reserves[5 minutes]: Sustained firefight.
-- Reserves[10 minutes|Default]: Long test with full fleets for ten minutes.

-- EmptyEpsilon TV stress fixture. SPDX-License-Identifier: GPL-2.0-or-later
-- This is a standalone scenario. It needs only stock ship templates.
local duration = {["2 minutes"] = 120, ["5 minutes"] = 300, ["10 minutes"] = 600}
local remaining, replacements, recalled
local navy = {faction = "Human Navy", prefix = "N", direction = 1}
local exuari = {faction = "Exuari", prefix = "X", direction = -1}

local function report()
    local status = recalled and "Reserves recalled" or string.format("%d s of reserves left", math.ceil(remaining))
    addGMMessage(string.format("%s. Human Navy losses %d. Exuari losses %d. Replacements %d.",
        status, navy.lost, exuari.lost, replacements))
end

local function recall()
    if not recalled then
        recalled = true
        report()
    end
end

-- Fifty lanes with ten ships per side. Each lane has six fighters, three
-- cruisers and one heavier ship. Stagger their entry to avoid stacking hulls.
local function deploy(side, lane, row, relief)
    local x = (lane - 25.5) * 480
    local y = 4000 - side.direction * (2350 + row * 210)
    local template = "MT52 Hornet"
    if row == 9 then
        template = lane % 4 == 0 and "Atlantis X23" or "Piranha F12"
    elseif row % 3 == 2 then
        template = "Phobos T3"
    end
    if relief then
        y = 4000 - side.direction * random(4700, 5600)
    end
    side.launched = side.launched + 1
    local ship = CpuShip():setTemplate(template):setFaction(side.faction)
    ship:setCallSign(side.prefix .. "-" .. side.launched)
    ship:setPosition(x + random(-145, 145), y + random(-48, 48))
    ship:setRotation(side.direction * 90)
    if side == navy or template == "MT52 Hornet" then ship:setScanned(true) end
    ship:orderDefendLocation(x, 4000 + random(-550, 550))
    ship:onDestroyed(function()
        side.lost = side.lost + 1
        if recalled then return end
        replacements = replacements + 1
        deploy(side, lane, row, true)
        -- Leave room for player ships and GM additions on bounded hosts.
        if replacements >= 16500 then recall() end
    end)
end

function init()
    remaining = duration[getScenarioSetting("Reserves")] or 600
    replacements, recalled = 0, false
    navy.launched, navy.lost = 0, 0
    exuari.launched, exuari.lost = 0, 0
    for lane = 1, 50 do
        for row = 0, 9 do
            deploy(navy, lane, row, false)
            deploy(exuari, lane, row, false)
        end
    end
    addGMFunction("Fleet report", report)
    addGMFunction("Recall reserves", recall)
end

function update(delta)
    if recalled then return end
    remaining = remaining - delta
    if remaining <= 0 then recall() end
end
