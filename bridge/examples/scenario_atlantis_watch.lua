-- Name: Birth of the Atlantis · First Watch
-- Description: Fly the original Atlantis trials. Ask Shipyard-Gamma who keeps the flight record. Then get JC-88's side of the story.
---
--- With AI hails and GM review enabled, you can negotiate an independent record before leaving the test range. One ship, two officers. Written replies still work offline.
-- Type: Mission

-- The original still owns every test, puzzle, order and victory condition.
require("scenario_08_atlantis.lua")
local originalInit, originalUpdate = init, update
local originalGamma = shipyardGammaComms
local originalReply = addCommsReply
local record, recorder, boat, boatLost, note, previousPhase
local closed, finding, correction
local rx, ry = 27600, 122800

-- The original mission has plain Yes/No buttons. Give First Watch its
-- own hints without touching the callbacks or the four numeric menus.
function addCommsReply(label, callback, options)
    if not options and (label == "Yes." or label == "No.") then
        local yes = label == "Yes."
        if mission_state == phase1WaitForContact and comms_target == shipyard_gamma then
            options = {hint=yes and "Report ready for your first mission" or "Ask for more time"}
        elseif (mission_state == phase2SeekArtifact or mission_state == phase2ReportArtifactReadings)
            and (comms_target == jc88 or comms_target == shipyard_gamma) then
            options = {hint=yes and "Report finding the signal source" or "Say you're still searching"}
        end
    end
    return originalReply(label, callback, options)
end

local ivesAccount = {
    hint="Ask who keeps the flight record",
    topic="Who keeps the trial record? What happened to Ren, the fitter, at the last inquiry?",
    line="The yard keeps the original. Last time, only a summary survived. I signed the finding that cost Ren a berth."
}
local bellAccount = {
    hint="Ask Bell about the last inquiry",
    topic="How does Bell feel about Ren, the fitter, and the yard's inquiry?",
    line="Ren taught my launch crew to count heads twice. Then the yard crossed one name off the roster on the strength of a summary."
}
local bellAdvice = {
    hint="Ask for advice on your first flight",
    topic="Advice for a new or nervous captain before their first flight. Reassurance, confidence or nerves.",
    improvise=true,
    line="Pick the quietest voice on your bridge, Captain. Ask what they've noticed. Then give them time to answer."
}

local function trials()
    return mission_state == phase1MessagePowerup or mission_state == phase1WaitForPowerup
        or mission_state == phase1WaitForSupplyPickup or mission_state == phase1ScanDummyShips
        or mission_state == phase1DestroyDummyShips or mission_state == phase1WaitForContact
end

local function orders()
    if mission_state == phase1MessagePowerup or mission_state == phase1WaitForPowerup then
        return "Engineering must bring all systems to 100%. Wait for Gamma to clear undocking."
    elseif mission_state == phase1WaitForSupplyPickup then
        return "Undocking cleared. Pick up F-1's missile supplies."
    elseif mission_state == phase1ScanDummyShips then
        return "Identify both dummies by scanning them before firing."
    elseif mission_state == phase1DestroyDummyShips then
        return "Test beams on Dummy-1 and a homing missile on Dummy-2."
    elseif mission_state == phase1WaitForContact then
        return "Trials complete. Contact Gamma when ready for the first mission."
    elseif mission_state == phase2WaitForJump then
        return "Dock with JC-88 for transport."
    elseif mission_state == phase2SeekArtifact or mission_state == phase2ReportArtifactReadings then
        return "Await the crew's actual readings. Our instruments are inconclusive. Never supply, guess or correct a reading."
    elseif mission_state == phase3EscapeTheKraylorDefenseLine then
        return "Do not engage. Rendezvous with JC-88 for evacuation."
    elseif mission_state == phase3ReportBackToShipyard then
        return "Home again. Report to Gamma. Supply-6 can recharge and restock the ship."
    elseif mission_state == phase3AnalyzingData then
        return "Gamma is analyzing the anomaly. No conclusions yet."
    elseif mission_state == phase4JumpBackToKraylorLine then
        return "Return with JC-88. Recover cargo from a Kraylor transport. Avoid the bases."
    elseif mission_state == phase4DestroyTheTransport then
        return "Wait for a clear shot at the transport. Recover the cargo and return immediately."
    elseif mission_state == phase4JumpBackToShipyard then
        return "Cargo aboard. Return to the carrier immediately."
    elseif mission_state == phase5DockWithShipyard then
        return "Dock at Gamma to deliver the documents."
    elseif mission_state == phase5OdinAttack then
        return "Evacuate. Save who you can."
    end
    return "Follow current radio orders. Do not anticipate the next assignment."
end

local function tellBoth(message)
    note = message
    if player:isValid() then player:addToShipLog(message, "Cyan") end
end

local function brief()
    previousPhase = mission_state
    if shipyard_gamma:isValid() then
        EEAI.setContext(shipyard_gamma, {orders=orders(), record=record, lastDispatch=note, finding=finding})
        if note then EEAI.setTestimony(shipyard_gamma, {ivesAccount, {topic="Current status of the trial record", line=note, hint="Check on the record"}}) end
    end
    if jc88:isValid() then
        -- Bell has the shared range dispatch, not Gamma's private conversations.
        EEAI.setContext(jc88, {watch=trials() and "On standby during trials" or orders(),
            record=record, lastDispatch=note, finding=finding})
        if note then EEAI.setTestimony(jc88, {bellAccount, bellAdvice, {topic="Current status of the trial record", line=note, hint="Check on the record"}}) end
    end
end

local function closeOffers()
    if shipyard_gamma:isValid() then
        EEAI.revokeGM(shipyard_gamma, "witness")
        EEAI.revokeGM(shipyard_gamma, "redact")
    end
end

local function closeRange(result, message)
    record = result
    if recorder and recorder:isValid() then recorder:destroy() end
    recorder = nil
    if jc88:isValid() then EEAI.revokeGM(jc88, "send_launch") end
    if boat and boat:isValid() and shipyard_gamma:isValid() then boat:orderDock(shipyard_gamma) end
    tellBoth(message)
    brief()
end

-- A trial record cannot prove what happened on an earlier flight. It can
-- change what Ives is willing to sign. The original report always goes first.
local function debriefing()
    return mission_state == phase3AnalyzingData or mission_state == phase4JumpBackToKraylorLine
end

local function fileStatement(source, target)
    if not debriefing() or source ~= player or target ~= shipyard_gamma or correction or not finding then
        setCommsMessage("The board is out of reach now.") return
    end
    correction = true
    tellBoth("Gamma filed a correction under Ives's name alone. Ren can challenge the finding. The inquiry remains open.")
    brief()
    setCommsMessage("Filed. One signature, mine. I wrote that I couldn't stand behind the finding. What happens next is up to Ren.")
    addCommsReply("What did Bell say?", function()
        setCommsMessage("He asked for a copy. For once, he and I agree on that.")
    end)
end

function shipyardGammaComms()
    local reporting = mission_state == phase3ReportBackToShipyard
    local result = originalGamma()
    if reporting and record ~= "Yard copy only" then
        if record == "Uncollected" or record == "Lost" then
            finding = "Ives: We lost the second record. I told the board I won't sign a finding based on the yard copy alone."
        elseif record:find("Anonymised", 1, true) then
            finding = "Bell: The fitters came forward together. You kept their names out of the file. They can speak for the watch, but the trace can't back up any one of them."
        else
            finding = "Ives: The trace shows a clean start. I read every name before I signed. On Ren's flight I had a single page, and I signed anyway."
        end
        tellBoth(finding)
        addCommsReply("What did the second record change?", function()
            setCommsMessage(finding .. "\n\nIves: I can put my own conduct on the record. I can't speak for Ren.")
        end)
        EEAI.setScript(shipyard_gamma, "Discuss the finding and your own accountability. Refer requests for a signed correction while in range. Today's evidence neither clears nor convicts Ren. No shortcuts or puzzle answers.")
        EEAI.allowGM(shipyard_gamma, {id="statement", mode="offer",
            hint="Ask Ives to correct the record",
            request="Ask Ives to file a correction about her own conduct in the inquiry.",
            brief="Ives may withdraw her certainty in a signed statement. Never promise reinstatement or a verdict. No other names or records may be released.",
            label="File Ives's correction", line="I'll put my name under it. Ren gets to decide whether to take it any further."}, fileStatement)
        brief()
    end
    return result
end

local function launch(source, target)
    if source ~= player or target ~= jc88 or not trials() or boat
        or not recorder or not recorder:isValid() then
        setCommsMessage("Window closed. I can't put a boat out there.")
        return
    end
    local x, y = jc88:getPosition()
    boat = CpuShip():setFaction("Human Navy"):setTemplate("Personnel Freighter 1")
        :setCallSign("Tender-7"):setPosition(x+800, y-600):setScanned(true)
        :setCommsScript(""):orderFlyTowardsBlind(rx, ry)
    tellBoth("JC-88 dispatched Tender-7. Science must scan the recorder before the tender can collect it.")
    brief()
    setCommsMessage("Seven's away. Keep your fire off that little hull. They need your scan to break the seal.")
end

local function witness(source, target)
    if source ~= player or target ~= shipyard_gamma or not trials() or record ~= "Yard copy only" then
        setCommsMessage("The record is closed.") return
    end
    closeOffers()
    record = "Raw recorder deployed. Names intact. Awaiting Science scan."
    recorder = Artifact():setPosition(rx,ry):setCallSign("Witness-1")
        :setScanningParameters(1,1):setDescriptions("Range recorder. Scan to countersign.",
        "Countersigned by Atlantis-1. The original power trace includes every fitter's name.")
    EEAI.allowGM(jc88, {id="send_launch", mode="act",
        hint="Request a tender to collect Witness-1",
        request="Arrange physical collection of Witness-1 by a tender.",
        brief="Dispatch the sole unarmed tender to retrieve Witness-1. Only on an explicit crew request for physical collection. The tender is vulnerable. It cannot perform the scan."}, launch)
    tellBoth("Witness-1 deployed between Gamma and the supply drop. Scan it, then come within 700 m or ask JC-88 for collection before accepting the mission.")
    brief()
    setCommsMessage("Witness-1 is on the line to the supply drop. Every signature stays. Have Science scan it. Get within 700 metres or ask Bell on JC-88 to send a boat.")
    addCommsReply("Whose signature is first?", function()
        setCommsMessage("Mine. I was on the board that blamed a fitter for a bad relay. We had a summary that time, too.")
    end)
end

local function redact(source, target)
    if source ~= player or target ~= shipyard_gamma or not trials() or record ~= "Yard copy only" then
        setCommsMessage("The record is closed.") return
    end
    closeOffers()
    record = "Anonymised summary delivered to JC-88. No raw trace or names on the independent copy."
    tellBoth("JC-88 received a summary. The watch is protected. An independent investigator cannot reconstruct individual actions.")
    brief()
    setCommsMessage("Bell has the summary. If a relay goes again, nobody can pin it on a fitter. Nobody can clear one, either.")
end

function init()
    originalInit()
    record = "Yard copy only"
    EEAI.giveShipAutonomy(shipyard_gamma, {
        name="Commander Ada Ives", race="human", sex="female", background="navy", seed=805,
        voiceRef="ives", canAskGM=true, testimony={ivesAccount},
        readbacks={["Yes."]="An affirmative for the log. Confirm, Captain?", ["No."]="I read that as a no. Confirm, Captain?"},
        persona="The yard's test officer. Spare, exact, more comfortable asking a question than making an excuse.",
        goal="Certify a safe ship and put your own name on the evidence.",
        followUp="When someone wants to control the report for an unclear reason, ask whose name they are trying to protect and why. Skip this when they already explained.",
        backstory="You signed an inquiry blaming a fitter called Ren for a bad relay. Only a summary survived. It cost Ren a berth. No one knows who was really responsible.",
        script="Run only the current test. When the record comes up, own what happened to Ren. Ask who should see the raw names. During trials, privately refer concrete requests for independent evidence or protected identities. Until confirmed, the yard alone holds the log.",
        refusal="I can sign what we measured. That's as far as my authority goes."
    })
    EEAI.giveShipAutonomy(jc88, {
        name="Captain Oren Bell", rig="human", sex="male", background="tsn", seed=882,
        voiceRef="bell", canAskGM=true, testimony={bellAccount, bellAdvice},
        persona="A carrier skipper. Slow to speak, wry when uneasy. You know the youngest deckhands by their first names.",
        goal="Bring the deck crew home and keep an honest record without exposing them casually.",
        backstory="Ren trained your launch crew to count heads twice. The inquiry cost Ren a berth. You never saw the raw trace. Those are all the facts you know about Ren.",
        script="Question whether public names are worth the risk. Discuss a tender only if the dispatch confirms a deployed recorder. Privately refer an explicit collection request when a recorder is out. Never promise a launch or a jump.",
        refusal="I won't put a crew over the side on that order."
    })
    EEAI.setGMBrief([[Protect the original trials, readings, jump and casualties. No credits, shortcuts, hints or retroactive success.
    A reasonable request to preserve evidence may open the independent record dilemma.
    Honor an explicit preference for privacy or raw data. For an open question requesting an alternative, offer both paths.
    A launch requires a specific request from the crew to retrieve a deployed recorder. Never treat a question about capability as consent.]])
    EEAI.allowGM(shipyard_gamma, {id="witness", mode="offer",
        hint="Discuss keeping an independent copy",
        veto={"without names","no names","strip the names","remove the names","protect their names","anonymous","anonymised","anonymized","redacted"},
        request="Arrange a second copy of the flight record outside the yard. Preserve raw signed evidence.",
        brief="Preserve the complete trial record outside the yard. The crew must scan a physical recorder before leaving the range. It contains names.",
        label="Deploy the signed recorder", line="I can release a raw recorder. Every name goes with it, mine first."}, witness)
    EEAI.allowGM(shipyard_gamma, {id="redact", mode="offer",
        hint="Ask how to protect the crew's identities",
        veto={"names intact","keep the names","signed record only","no summary","unredacted"},
        request="Arrange a copy with the names removed to protect the watch.",
        brief="Send JC-88 an independent anonymised summary immediately. Protects junior staff but loses the detailed evidence forever.",
        label="Send a summary without names", line="Bell can keep a summary with the names stripped. It won't stand up to an inquiry."}, redact)
    brief()
end

function update(delta)
    originalUpdate(delta)
    if not player:isValid() then return end
    if previousPhase ~= mission_state then
        if not closed and not trials() then
            closed = true
            closeOffers()
            if shipyard_gamma:isValid() then
                EEAI.setScript(shipyard_gamma, "Trials are closed. You may discuss the record on file. Follow current orders and take only the crew's own readings.")
            end
            if jc88:isValid() then
                EEAI.setScript(jc88, "Flights to the range are closed. Keep your people safe. Await the actual docking and sensor reports. Never supply readings.")
            end
            if recorder then
                closeRange("Uncollected", "Departure window closed. Witness-1 wiped its unclaimed trace.")
            end
        end
        if finding and not debriefing() and shipyard_gamma:isValid() then
            EEAI.revokeGM(shipyard_gamma, "statement")
            EEAI.setScript(shipyard_gamma, "The inquiry is out of range. Follow current orders. No promises about Ren.")
        end
        brief()
    end
    if not trials() or not recorder then return end
    if not recorder:isValid() then
        closeRange("Lost", "Witness-1 lost. The yard still holds the original. No second trace recovered.")
        return
    end
    if boat and not boat:isValid() and not boatLost then
        boatLost = true
        tellBoth("Tender-7 lost. Collect the recorder yourselves before accepting the mission.")
        brief()
    end
    if not recorder:isScannedBy(player) then return end
    if distance(player, recorder) < 700 then
        closeRange("Countersigned and aboard Atlantis-1", "Witness-1 aboard. The fitters and Ives are on the same record now.")
    elseif boat and boat:isValid() and distance(boat, recorder) < 900 then
        closeRange("Countersigned and collected by Tender-7", "Tender-7 copied the signed trace to JC-88. Bell acknowledged every name, starting with Ives.")
    elseif record ~= "Countersigned, awaiting collection" then
        record = "Countersigned, awaiting collection"
        tellBoth("Science countersigned Witness-1. Approach within 700 m or arrange collection through JC-88.")
        brief()
    end
end
