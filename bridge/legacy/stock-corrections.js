// Generated with node tools/stock-corrections.mjs from legacy/patches/.
export const corrections = {
  "scenario_20_training1.lua": [
    {
      "offset": 98,
      "before": [
        "            bonusString = _(\"msgMainscreen-bonusTarget\", \"destroyed.\")",
        "        end",
        "        globalMessage(string.format(_(\"msgMainscreen\", [[Mission Complete.",
        "Your Time: %d",
        "Bonus target %s",
        "",
        "If you feel ready for combat, play scenario 'Basic Battle'."
      ],
      "after": [
        "            bonusString = _(\"msgMainscreen-bonusTarget\", \"destroyed.\")",
        "        end",
        "        globalMessage(string.format(_(\"msgMainscreen\", [[Mission Complete.",
        "Your Time: %s",
        "Bonus target %s",
        "",
        "If you feel ready for combat, play scenario 'Basic Battle'."
      ]
    }
  ],
  "scenario_24_iris.lua": [
    {
      "offset": 1353,
      "before": [
        "\t\t\tend",
        "\t\tend",
        "\t\tif straw_neb ~= nil then",
        "\t\t\tlocal block_warp_jammer = WarpJammer()",
        "\t\t\tlocal bwj_x, bwj_y = vectorFromAngle(straw_neb.iris_angle,block_dist,true)",
        "\t\t\tblock_warp_jammer:setPosition(bwj_x + center_x, bwj_y + center_y):setRange(random(7000,15000))",
        "\t\t\tblock_warp_jammer.range = block_warp_jammer:getRange()"
      ],
      "after": [
        "\t\t\tend",
        "\t\tend",
        "\t\tif straw_neb ~= nil then",
        "\t\t\tlocal block_warp_jammer = WarpJammer():setFaction(\"Independent\")",
        "\t\t\tlocal bwj_x, bwj_y = vectorFromAngle(straw_neb.iris_angle,block_dist,true)",
        "\t\t\tblock_warp_jammer:setPosition(bwj_x + center_x, bwj_y + center_y):setRange(random(7000,15000))",
        "\t\t\tblock_warp_jammer.range = block_warp_jammer:getRange()"
      ]
    }
  ],
  "scenario_48_visitors.lua": [
    {
      "offset": 521,
      "before": [
        "\taddGMFunction(button_label,function()",
        "\t\tserver_voices = false",
        "\t\tadjustServerVoices()",
        "\tend)"
      ],
      "after": [
        "\taddGMFunction(button_label,function()",
        "\t\tserver_voices = false",
        "\t\tfor _,clip in ipairs(voice_queue) do voice_played[clip] = nil end",
        "\t\tvoice_queue = {}",
        "\t\tadjustServerVoices()",
        "\tend)"
      ]
    },
    {
      "offset": 3178,
      "before": [
        "\t\t\taddCommsReply(_(\"DispatchOffice-comms\",\"Stand down\"), function()",
        "\t\t\t\tsetCommsMessage(_(\"DispatchOffice-comms\",\"Congratulations and thank you\"))",
        "\t\t\t\tplayVoice(\"Pat05\")",
        "\t\t\t\tshowEndStats()",
        "\t\t\t\tvictory(\"Human Navy\")"
      ],
      "after": [
        "\t\t\taddCommsReply(_(\"DispatchOffice-comms\",\"Stand down\"), function()",
        "\t\t\t\tsetCommsMessage(_(\"DispatchOffice-comms\",\"Congratulations and thank you\"))",
        "\t\t\t\tplayClosingVoice(\"Pat05\")",
        "\t\t\t\tshowEndStats()",
        "\t\t\t\tvictory(\"Human Navy\")"
      ]
    },
    {
      "offset": 3277,
      "before": [
        "\t\t\t\t\t\t\t\tsetCommsMessage(second_plot.desc)",
        "\t\t\t\t\t\t\t\tif server_voices then",
        "\t\t\t\t\t\t\t\t\tplayVoice(second_plot)",
        "\t\t\t\t\t\t\t\tend",
        "\t\t\t\t\t\t\t\tprimaryOrders = second_plot.order"
      ],
      "after": [
        "\t\t\t\t\t\t\t\tsetCommsMessage(second_plot.desc)",
        "\t\t\t\t\t\t\t\tif server_voices then",
        "\t\t\t\t\t\t\t\t\tplayVoice(second_plot.voice)",
        "\t\t\t\t\t\t\t\tend",
        "\t\t\t\t\t\t\t\tprimaryOrders = second_plot.order"
      ]
    },
    {
      "offset": 3309,
      "before": [
        "\t\t\taddCommsReply(_(\"DispatchOffice-comms\",\"Stand down\"), function()",
        "\t\t\t\tsetCommsMessage(_(\"DispatchOffice-comms\",\"Congratulations and thank you\"))",
        "\t\t\t\tplayVoice(\"Tracy04\")",
        "\t\t\t\tshowEndStats()",
        "\t\t\t\tvictory(\"Human Navy\")"
      ],
      "after": [
        "\t\t\taddCommsReply(_(\"DispatchOffice-comms\",\"Stand down\"), function()",
        "\t\t\t\tsetCommsMessage(_(\"DispatchOffice-comms\",\"Congratulations and thank you\"))",
        "\t\t\t\tplayClosingVoice(\"Tracy04\")",
        "\t\t\t\tshowEndStats()",
        "\t\t\t\tvictory(\"Human Navy\")"
      ]
    },
    {
      "offset": 3371,
      "before": [
        "\t\t\taddCommsReply(_(\"DispatchOffice-comms\",\"Stand down\"), function()",
        "\t\t\t\tsetCommsMessage(_(\"DispatchOffice-comms\",\"Congratulations and thank you\"))",
        "\t\t\t\tplayVoice(\"Hayden08\")",
        "\t\t\t\tshowEndStats()",
        "\t\t\t\tvictory(\"Human Navy\")"
      ],
      "after": [
        "\t\t\taddCommsReply(_(\"DispatchOffice-comms\",\"Stand down\"), function()",
        "\t\t\t\tsetCommsMessage(_(\"DispatchOffice-comms\",\"Congratulations and thank you\"))",
        "\t\t\t\tplayClosingVoice(\"Hayden08\")",
        "\t\t\t\tshowEndStats()",
        "\t\t\t\tvictory(\"Human Navy\")"
      ]
    },
    {
      "offset": 5833,
      "before": [
        "\tend",
        "end",
        "function handleVoiceQueue(delta)",
        "\tif #voice_queue > 0 then"
      ],
      "after": [
        "\tend",
        "end",
        "function playClosingVoice(clip)",
        "\t-- The normal queue stops advancing after victory().",
        "\tvoice_queue = {}",
        "\tvoice_play_time = nil",
        "\tplayVoice(clip)",
        "\thandleVoiceQueue()",
        "end",
        "function handleVoiceQueue(delta)",
        "\tif #voice_queue > 0 then"
      ]
    },
    {
      "offset": 7214,
      "before": [
        "\tif station_cure_count < #belt1Stations then",
        "\t\tif getScenarioTime() > virus_time then",
        "\t\t\tplayVoice(\"Tracy13\")",
        "\t\t\tshowEndStats(_(\"virus-msgMainscreen\",\"Pandemic\"))",
        "\t\t\tvictory(\"Exuari\")"
      ],
      "after": [
        "\tif station_cure_count < #belt1Stations then",
        "\t\tif getScenarioTime() > virus_time then",
        "\t\t\tplayClosingVoice(\"Tracy13\")",
        "\t\t\tshowEndStats(_(\"virus-msgMainscreen\",\"Pandemic\"))",
        "\t\t\tvictory(\"Exuari\")"
      ]
    },
    {
      "offset": 7330,
      "before": [
        "\t\tintel_attack = false",
        "\telse",
        "\t\tplayVoice(\"Tracy11\")",
        "\t\tshowEndStats(_(\"targetInt-msgMainscreen\",\"Exuari destroyed station\"))",
        "\t\tvictory(\"Exuari\")"
      ],
      "after": [
        "\t\tintel_attack = false",
        "\telse",
        "\t\tplayClosingVoice(\"Tracy11\")",
        "\t\tshowEndStats(_(\"targetInt-msgMainscreen\",\"Exuari destroyed station\"))",
        "\t\tvictory(\"Exuari\")"
      ]
    },
    {
      "offset": 7343,
      "before": [
        "function checkTargetIntelEvents(delta)",
        "\tif intel_station == nil or not intel_station:isValid() or target_station == nil or not target_station:isValid() then",
        "\t\tplayVoice(\"Tracy10\")",
        "\t\tshowEndStats(_(\"targetInt-msgMainscreen\",\"Exuari destroyed station\"))",
        "\t\tvictory(\"Exuari\")"
      ],
      "after": [
        "function checkTargetIntelEvents(delta)",
        "\tif intel_station == nil or not intel_station:isValid() or target_station == nil or not target_station:isValid() then",
        "\t\tplayClosingVoice(\"Tracy10\")",
        "\t\tshowEndStats(_(\"targetInt-msgMainscreen\",\"Exuari destroyed station\"))",
        "\t\tvictory(\"Exuari\")"
      ]
    }
  ],
  "scenario_57_shoreline.lua": [
    {
      "offset": 5816,
      "before": [
        "\tend",
        "--]]",
        "\tif #patrol_fleet > 7 then",
        "\t\tprint(\"-----     Patrol fleet larger than available formations\")",
        "\tend",
        "\tlocal form_index = math.random(1,4)",
        "\tfor pfi, ship in ipairs(patrol_fleet) do"
      ],
      "after": [
        "\tend",
        "--]]",
        "\tif #patrol_fleet > 7 then",
        "\t\t-- Use a ring with approximately the authored formation spacing.",
        "\t\tlocal count = #patrol_fleet",
        "\t\tlocal ring = {}",
        "\t\tlocal radius = math.max(1600, count * 800 / (2 * math.pi))",
        "\t\tfor i = 1, count do",
        "\t\t\tring[i] = {angle = (i - 1) * 360 / count, dist = radius}",
        "\t\tend",
        "\t\tformation_groups[count] = {ring, ring, ring, ring}",
        "\tend",
        "\tlocal form_index = math.random(1,4)",
        "\tfor pfi, ship in ipairs(patrol_fleet) do"
      ]
    }
  ],
  "scenario_60_captureFlag.lua": [
    {
      "offset": 5484,
      "before": [
        "\t\t\tend",
        "\t\tend)",
        "\tend",
        "\tif goods[comms_target] ~= nil then",
        "\t\taddCommsReply(_(\"trade-comms\", \"Buy, sell, trade\"), function()",
        "\t\t\toMsg = string.format(_(\"trade-comms\", \"Station %s:\\nGoods or components available: quantity, cost in reputation\\n\"),comms_target:getCallSign())",
        "\t\t\tgi = 1\t\t-- initialize goods index"
      ],
      "after": [
        "\t\t\tend",
        "\t\tend)",
        "\tend",
        "\tif goods[comms_target] ~= nil and #goods[comms_target] > 0 then",
        "\t\taddCommsReply(_(\"trade-comms\", \"Buy, sell, trade\"), function()",
        "\t\t\toMsg = string.format(_(\"trade-comms\", \"Station %s:\\nGoods or components available: quantity, cost in reputation\\n\"),comms_target:getCallSign())",
        "\t\t\tgi = 1\t\t-- initialize goods index"
      ]
    },
    {
      "offset": 5789,
      "before": [
        "\t\t\taddCommsReply(_(\"Back\"), commsStation)",
        "\t\tend)",
        "\t\tgoodsQuantityAvailable = 0",
        "\t\tgi = 1",
        "\t\trepeat",
        "\t\t\tif goods[comms_target][gi][2] > 0 then",
        "\t\t\t\tgoodsQuantityAvailable = goodsQuantityAvailable + goods[comms_target][gi][2]",
        "\t\t\tend",
        "\t\t\tgi = gi + 1",
        "\t\tuntil(gi > #goods[comms_target])",
        "\t\tif goodsQuantityAvailable > 0 then",
        "\t\t\taddCommsReply(_(\"trade-comms\", \"What goods do you have available for sale or trade?\"), function()",
        "\t\t\t\toMsg = string.format(_(\"trade-comms\", \"Station %s:\\nGoods or components available: quantity, cost in reputation\\n\"),comms_target:getCallSign())"
      ],
      "after": [
        "\t\t\taddCommsReply(_(\"Back\"), commsStation)",
        "\t\tend)",
        "\t\tgoodsQuantityAvailable = 0",
        "\t\tfor _, good in ipairs(goods[comms_target] or {}) do",
        "\t\t\tif good[2] > 0 then",
        "\t\t\t\tgoodsQuantityAvailable = goodsQuantityAvailable + good[2]",
        "\t\t\tend",
        "\t\tend",
        "\t\tif goodsQuantityAvailable > 0 then",
        "\t\t\taddCommsReply(_(\"trade-comms\", \"What goods do you have available for sale or trade?\"), function()",
        "\t\t\t\toMsg = string.format(_(\"trade-comms\", \"Station %s:\\nGoods or components available: quantity, cost in reputation\\n\"),comms_target:getCallSign())"
      ]
    },
    {
      "offset": 5950,
      "before": [
        "\t\t\telse",
        "\t\t\t\tbrainCheck = 1",
        "\t\t\tend",
        "\t\t\tfor gi=1,#goods[stationList[sti]] do",
        "\t\t\t\tif random(1,10) <= brainCheck then",
        "\t\t\t\t\ttable.insert(comms_target.goodsKnowledge,stationList[sti]:getCallSign())",
        "\t\t\t\t\ttable.insert(comms_target.goodsKnowledgeSector,stationList[sti]:getSectorName())"
      ],
      "after": [
        "\t\t\telse",
        "\t\t\t\tbrainCheck = 1",
        "\t\t\tend",
        "\t\t\tfor gi=1,#(goods[stationList[sti]] or {}) do",
        "\t\t\t\tif random(1,10) <= brainCheck then",
        "\t\t\t\t\ttable.insert(comms_target.goodsKnowledge,stationList[sti]:getCallSign())",
        "\t\t\t\t\ttable.insert(comms_target.goodsKnowledgeSector,stationList[sti]:getSectorName())"
      ]
    }
  ]
}
