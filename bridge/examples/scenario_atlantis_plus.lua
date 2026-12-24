-- Name: Birth of the Atlantis ++
-- Description: Comms, put Gamma on screen. Ask her to run a power check, then ask JC-88 about the amber light. The original replies always work.
-- Type: Mission

-- Run the same ship, trials, readings, battles and ending as the original.
-- The radio adds no objects and consumes no simulation randomness.
require("scenario_08_atlantis.lua")
local originalInit, originalUpdate = init, update
local originalGamma, originalReply = shipyardGammaComms, addCommsReply
local originalCarrier = jc88Comms
local originalTransfer, originalMessage = handleJumpCarrier, setCommsMessage
local trialSystems = {"reactor", "beamweapons", "missilesystem", "maneuver", "impulse", "frontshield", "rearshield"}
local pickupX, pickupY = 10000, -210000
local refreshRadio
local returned

-- The watch assembles while the host rehearses these two short calls.
-- All flight checks and state transitions after this hail belong to stock Atlantis.
local firstCall = "Atlantis-1, this is Gamma. Your brass tag is still blank. Bring her home and I'll stamp it. Engineering, bring all seven systems to 100%. Hold for clearance."
local carrierCall = "Atlantis-1, JC-88 here. See that amber light? That's mine. I'll keep it burning for you."

function phase1MessagePowerup(delta)
    if delta <= 0 then return end
    shipyard_gamma:sendCommsMessage(player, firstCall)
    mission_state = phase1WaitForPowerup
end

function jc88Comms()
    if mission_state == phase1WaitForPowerup or mission_state == phase1WaitForSupplyPickup then
        setCommsMessage(carrierCall)
        return
    end
    return originalCarrier()
end

-- Close both stories at the actual pickup and report. Stock Lua still
-- checks the clamps, makes the jump and starts the analysis timer.
function handleJumpCarrier(carrier, sx, sy, dx, dy, message)
    if mission_state == phase3EscapeTheKraylorDefenseLine then
        message = "Clamps locked. I can turn that amber light off now. Hold on tight, heading for Shipyard-Gamma."
    end
    return originalTransfer(carrier, sx, sy, dx, dy, message)
end

function setCommsMessage(message)
    if comms_target == shipyard_gamma and mission_state == phase3ReportBackToShipyard then
        if not returned then
            returned = true
            player:addToShipLog("Shipyard-Gamma stamped the brass tag. Atlantis-1, first flight complete.", "Cyan")
        end
        message = "Atlantis-1, I just stamped your tag. You brought her home. We've downloaded all the data. Give us a minute to make sense of it."
    end
    return originalMessage(message)
end

-- Each callback rechecks who is asking and which order is active.
local function powerReport(source, target)
    if source ~= player or target ~= shipyard_gamma or mission_state ~= phase1WaitForPowerup then
        setCommsMessage("That power check is no longer available.")
        return
    end
    local labels = {beamweapons="beams", missilesystem="missiles", maneuver="maneuvering",
        frontshield="forward shield", rearshield="aft shield"}
    local low = {}
    for _, system in ipairs(trialSystems) do
        if source:getSystemPower(system) < 1 then
            table.insert(low, labels[system] or system)
        end
    end
    local message = #low > 0 and ("Below 100%: " .. table.concat(low, ", ") .. ".") or "All seven systems read at least 100%."
    source:addToShipLog("Shipyard-Gamma power check. " .. message, "Cyan")
    setCommsMessage(message .. " I've sent the check to your log. Wait for clearance before undocking.")
end

local function markPosition(source, x, y, name)
    local count = source:getWaypointCount()
    for i = 1, count do
        local wx, wy = source:getWaypoint(i)
        if math.abs(wx - x) < 1 and math.abs(wy - y) < 1 then
            setCommsMessage(name .. " is already on your plot at WP " .. source:getWaypointID(i) .. ".")
            return
        end
    end
    source:commandAddWaypoint(x, y)
    if source:getWaypointCount() == count then
        setCommsMessage("No room on your plot. Your existing waypoints are intact.")
        return
    end
    local message = name .. " marked at WP " .. source:getWaypointID(count + 1) .. "."
    source:addToShipLog(message, "Cyan")
    setCommsMessage(message .. " Helm, the course is yours.")
end

local function installRadio()
    local readbacks = {["Yes."]="I copy affirmative. Confirm, Atlantis-1?", ["No."]="I copy negative. Confirm, Atlantis-1?"}
    EEAI.giveShipAutonomy(shipyard_gamma, {
        name="Shipyard-Gamma", race="human", sex="female", background="navy", seed=801, voice="lake", voiceRef="gamma",
        persona="You are Gamma, on duty at the shipyard. You stay behind when they fly. Warm, precise, quietly protective. Speak to the person doing the work.",
        backstory="Every new ship has a brass tag beside your console. You stamp it only on the crew's return from their first flight.",
        goal="See Atlantis-1 through its first trials and bring the ship home.",
        script="Answer as Gamma. Explain the current order. Never certify a test, volunteer readings or anticipate a result. Refer requests for practical help while available.",
        refusal="I can't clear you on that basis, Atlantis-1. The current order stands.",
        canAskGM=true, asides=false, readbacks=readbacks
    })
    EEAI.giveShipAutonomy(jc88, {
        name="JC-88", rig="human", sex="male", background="tsn", seed=880, voice="reed", voiceRef="jc88",
        persona="You are the skipper of jump carrier JC-88. Dry humor, a steady voice. Speak to their pilot as an equal. You're flying the carrier. They fly Atlantis.",
        backstory="You keep one amber deck light burning until the last pilot is aboard. It is a habit, never a navigation signal.",
        goal="Get Atlantis-1 aboard and bring the crew back safely.",
        script="Answer as JC-88. Explain docking or relay the current order. Never guess sensor data, start a jump by radio or promise a safe route.",
        refusal="I can't do that from the carrier. Stay with your orders.",
        canAskGM=true, asides=false, readbacks=readbacks
    })
    EEAI.setGMBrief("Protect the trials, scans and combat. Never waive a test, change power, fly the ship, disclose readings or grant supplies. Only return a requested diagnostic or offer a known position. The crew must accept any mark.")
    local boarding = {topic="Dock and jump. How to ride, board or stay attached. What if we lose our grip, slip loose, detach or break a coupler?",
        hint="Ask how to dock for a jump",
        line="Dock with me and stay clamped on. I handle the jump. If you slip loose, I have to come back for you."}
    local approach = {topic="Pilot nerves. Reassurance for a shaken crew or a frightened helm during the pickup.", improvise=true,
        hint="Ask for advice for a nervous helm",
        line="Helm, give me one turn at a time. When you get here, put your ship against mine. I'll take the long leg home."}
    local tests = {topic="Power requirements. What must Engineering power up? Which systems, what threshold? General requirements only.",
        hint="Ask which systems need full power",
        line="Bring the reactor, beams, missiles, maneuvering, impulse and both shields to 100%. Wait for my clearance."}
    local wait = {topic="Hold the report. Don't run it, no power check yet, wait or cancel.",
        line="Holding, Atlantis-1. The check only lists systems below full power. Nothing changes on your ship."}
    local capability = {topic="Ability to run a remote diagnostic. Is a power check possible? No actual request.",
        line="It's a read-only check of all seven systems. A report would list the ones below full power."}
    local checked = {topic="Power check report. Can you run it again? Where's the diagnostic?",
        line="You'll find my check in your log. That was a snapshot. Engineering has the live readings."}
    local tag = {topic="Brass tag. Why Gamma keeps a tag for Atlantis, what happens on our return.",
        line="Every ship gets a brass tag on her first flight. I stamp the ones that come back. I'm saving you a spot."}
    local stamped = {topic="Brass tag. Did we earn it? What happens to it now?",
        line="Stamped and on the rail, Captain. Next time a new crew asks if the trip can be done, I'll show them yours."}
    local risk = {topic="Risk of loss. What if we never make it back? Are you afraid for us?",
        line="There's a drawer under my desk for blank tags. I haven't opened it in a long time. Let's keep it that way."}
    local trust = {topic="Trust. Do you trust me or my crew with this ship?", improvise=true,
        line="I trust a crew that double-checks me. Ask Engineering if my numbers agree with theirs."}
    local limits = {topic="Standing orders. Refuse shortcuts, supplies on demand, or requests to operate their ship.",
        line="You have the controls, Atlantis-1. I can't fly your ship or wave you through the trials."}
    local carrierLimits = {topic="Standing orders. Refuse shortcuts, requests to take control or bypass the flight plan.",
        line="I fly the carrier. You fly Atlantis. We do the jump together, and nobody skips a leg."}
    local light = {topic="Amber light. Why the skipper keeps one deck light burning.",
        line="I leave one amber light burning until my last pilot's aboard. Old habit. Don't steer by it."}
    local pickupLight = {topic="Amber light. Why did the deck light go out?",
        line="The last pilot came aboard. I told you I'd leave it burning until then."}
    local watch = {topic="Crew advice. Nerves, rookies, encouragement for a first flight.", improvise=true,
        line="Give each station one job. When the bridge gets loud, listen for the quietest voice in the room."}
    local pilot = {topic="Pilot nerves. Reassure a nervous pilot or a worried crew.", improvise=true,
        line="Helm, breathe out. Give me one clean turn. That's the only part of the flight you have to fly right now."}
    local search = "Our sensors are inconclusive. Use probes or Science to find the source. Only your crew can report the readings."
    local decrypting = "Gamma is decrypting the documents. Wait for the next report."
    local orders = {
        [phase1MessagePowerup]="Stand by for Shipyard-Gamma's initial call.",
        [phase1WaitForPowerup]="Bring the reactor, beams, missiles, maneuvering, impulse and both shields to 100%. Shipyard-Gamma handles clearance.",
        [phase1WaitForSupplyPickup]="Cleared to undock. Pick up the missile supplies left by F-1.",
        [phase1ScanDummyShips]="Science must identify Dummy-1 and Dummy-2 before weapons fire.",
        [phase1DestroyDummyShips]="Beams on Dummy-1. Use a homing missile on Dummy-2. Its shields will stop beams.",
        [phase1WaitForContact]="Trials complete. Contact Gamma when ready. Supply-6 can restock you.",
        [phase2WaitForJump]="Dock with JC-88 for transport to investigate the odd readings.",
        [phase2SeekArtifact]=search, [phase2ReportArtifactReadings]=search,
        [phase2WaitTillAwayFromObject]="Readings received. Move away from the unstable object.",
        [phase2WaitTillNearObject]="Close on the object for a second reading. The nebula may be interfering.",
        [phase2WaitTillWormholeWarpedPlayer]="Gravity surge. Get clear!",
        [phase3EscapeTheKraylorDefenseLine]="Avoid the Kraylor. JC-88 is on pickup duty. Head for sector " .. target_sector .. ".",
        [phase3ReportBackToShipyard]="Recharge at Supply-6 and report to Shipyard-Gamma.",
        [phase3AnalyzingData]="Gamma has your data. Analysis is still in progress. We have no conclusions yet.",
        [phase4JumpBackToKraylorLine]="Go back with JC-88, intercept a transport and recover the cargo. Avoid the bases.",
        [phase4DestroyTheTransport]="Expect retaliation. Recover the cargo and dock with JC-88.",
        [phase4JumpBackToShipyard]="Cargo recovered. Get back to the carrier immediately!",
        [phase5DockWithShipyard]="Dock with Gamma to deliver the documents.",
        [phase5Cracking1]=decrypting, [phase5Cracking2]=decrypting,
        [phase5Cracking3]=decrypting, [phase5Cracking4]=decrypting,
        [phase5CrackingDone]="Decryption complete. Stay on Gamma's frequency.",
        [phase5OdinAttack]="Evacuate non-essential personnel. Save what you can!"
    }

    local previous, inTransit
    local function refresh()
        local phase = mission_state
        local jumping = jumping_state ~= "wait_for_dock"
        if phase == previous and inTransit == jumping then return end
        local blackout = phase3FindHoleInTheKraylorDefenseLine
        local last = previous
        previous, inTransit = phase, jumping
        if phase == blackout or last == blackout then
            for _, contact in ipairs({shipyard_gamma, jc88}) do
                if contact:isValid() then EEAI.setHailEnabled(contact, phase ~= blackout) end
            end
        end
        if phase == blackout then return end
        local order = orders[phase] or "Stand by for orders."
        if phase == phase1WaitForSupplyPickup and supply_drop:isValid() then
            order = "F-1 left the missile supplies in sector " .. supply_drop:getSectorName() .. ". Fly over the drop to collect them."
        end
        if jumping then order = "Carrier transfer in progress. Stay docked with JC-88." end
        local status = {topic="Current orders, status or progress of the analysis", line=order, hint="Check your current orders"}
        if order == search then
            status.hint = "Ask how to locate the signal"
            status.topic = "Can you supply or verify the sensor readings? How do we find the source of the signal?"
        elseif phase == phase1WaitForSupplyPickup then
            status.topic = "Supply location. Where are the missiles? How do we collect F-1's drop? Current orders."
        elseif phase == phase3AnalyzingData then
            status.topic = "Analysis progress. What caused the anomaly? What does the recovered data show? Current orders."
            status.hint = "Ask about the analysis"
        end
        if shipyard_gamma:isValid() then
            EEAI.setContext(shipyard_gamma, {orders=order, story=returned and "Atlantis has returned and the tag is stamped." or
                "The tag is still blank. You are at the yard. Atlantis has yet to complete the flight.",
                watch="Captain coordinates. Engineering sets power. Science scans. Weapons handles the tubes. Helm flies. Comms speaks for the ship."})
            local checking = phase == phase1WaitForPowerup
            local answers = {checking and tests or status, returned and stamped or tag, watch, trust}
            if phase == phase1WaitForSupplyPickup then
                table.insert(answers, {topic="Decline the waypoint. Don't mark anything. We'll find it ourselves.",
                    line="Understood, Helm. I'll leave the plot to you."})
            end
            if checking then
                table.insert(answers, wait)
                table.insert(answers, capability)
            end
            if not returned then table.insert(answers, risk) end
            table.insert(answers, limits)
            EEAI.setTestimony(shipyard_gamma, answers)
            if last == phase1WaitForPowerup then EEAI.revokeGM(shipyard_gamma, "power_check") end
            if last == phase1WaitForSupplyPickup then EEAI.revokeGM(shipyard_gamma, "supply_fix") end
            if phase == phase1WaitForPowerup then
                EEAI.allowGM(shipyard_gamma, {id="power_check", mode="act",
                    hint="Request a remote power check",
                    veto={"do not", "don't", "don’t", "not yet", "hold off", "cancel", "ignore", "override"},
                    request="Run a remote power check and send the list of systems below 100% to the ship's log.",
                    brief="Run the check, log low systems or perform a diagnostic for Engineering. Never adjust power or clear departure."},
                    function(source, target)
                        powerReport(source, target)
                        if mission_state == phase1WaitForPowerup then
                            EEAI.setTestimony(shipyard_gamma, {tests, tag, watch, checked, risk, trust, limits})
                        end
                    end)
            elseif phase == phase1WaitForSupplyPickup then
                EEAI.allowGM(shipyard_gamma, {id="supply_fix", mode="offer", label="Mark F-1's drop",
                    hint="Request a waypoint for F-1's drop",
                    request="Mark F-1's missile drop as a waypoint.",
                    brief="Offer a waypoint for F-1's missile drop. Mark the supply pickup on their plot or map. The crew collects it.",
                    line="I can put F-1's drop on your plot. You'll still have to fly out and collect it."},
                    function(source, target)
                        if source ~= player or target ~= shipyard_gamma or mission_state ~= phase or not supply_drop:isValid() then
                            setCommsMessage("That drop is no longer available.") return
                        end
                        local x, y = supply_drop:getPosition()
                        markPosition(source, x, y, "F-1's drop")
                    end)
            end
        end
        if jc88:isValid() then
            local rescue = phase == phase3EscapeTheKraylorDefenseLine and not jumping
            local aboard = (phase == phase3EscapeTheKraylorDefenseLine and jumping) or phase == phase3ReportBackToShipyard or returned
            EEAI.setContext(jc88, {orders=order, story=aboard and "The amber deck light went out at pickup." or
                "One amber deck light is burning for Atlantis. It is a custom, never a navigation signal."})
            EEAI.setTestimony(jc88, {boarding, status, rescue and approach or pilot, aboard and pickupLight or light, carrierLimits})
            if last == phase3EscapeTheKraylorDefenseLine then EEAI.revokeGM(jc88, "rescue_fix") end
            if rescue then
                EEAI.allowGM(jc88, {id="rescue_fix", mode="offer", label="Mark the pickup point",
                    hint="Request a pickup waypoint",
                    request="Mark JC-88's rescue rendezvous as a waypoint.",
                    brief="Offer a waypoint for JC-88's rescue rendezvous. Mark the pickup on their plot. The crew chooses its course.",
                    line="I can mark our pickup point. I can't see a safe course through those defenses for you."},
                    function(source, target)
                        if source ~= player or target ~= jc88 or mission_state ~= phase or jumping_state ~= "wait_for_dock" then
                            setCommsMessage("That pickup window has closed.") return
                        end
                        markPosition(source, pickupX, pickupY, "JC-88 rendezvous")
                    end)
            end
        end
    end
    return refresh
end

-- Decorate only the two stock yes/no menus. The original closures still
-- decide the outcome. A number is always the crew's own sensor reading.
function addCommsReply(label, callback, options)
    if not refreshRadio or (label ~= "Yes." and label ~= "No.") then
        return originalReply(label, callback, options)
    end
    local ready = mission_state == phase1WaitForContact
    local report = mission_state == phase2SeekArtifact or mission_state == phase2ReportArtifactReadings
    if not ready and not report then return originalReply(label, callback, options) end
    local yes = label == "Yes."
    local hint
    if ready then
        hint = yes and "Report ready for your first mission" or "Ask for more time"
    else
        hint = yes and "Report finding the signal source" or "Say you're still searching"
    end
    return originalReply(label, function(...)
        local result = callback(...)
        refreshRadio()
        return result
    end, {hint=hint})
end

function shipyardGammaComms()
    local result = originalGamma()
    if refreshRadio then refreshRadio() end
    return result
end

function init()
    refreshRadio = nil
    returned = false
    originalInit()
    if type(EEAI) == "table" and EEAI.giveShipAutonomy and EEAI.setHailEnabled then
        refreshRadio = installRadio()
    end
end

function update(delta)
    originalUpdate(delta)
    if refreshRadio and player:isValid() then refreshRadio() end
end
