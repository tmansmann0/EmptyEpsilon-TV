import { ecsCompat } from './ecs-compat.js';
import { componentProxySource } from './component-state.js';

// Only this trusted chunk can access the bridge dispatcher and text loader.
// Mission files run in plain Lua environments that share the documented API.
export const bootstrap = String.raw`
local host, compile, protectedCall = __ee_host, load, pcall
local rawType, rawTostring, rawPairs, rawIpairs = type, tostring, pairs, ipairs
local rawSet, rawGet, rawNext, rawMeta = rawset, rawget, next, setmetatable
local rawPack, rawUnpack = table.pack, table.unpack
local root = _G
local nativeCoroutine=coroutine
__ee_host, load, loadfile, dofile, collectgarbage = nil, nil, nil, nil, nil
package, io, os, debug, coroutine, fengari, js = nil, nil, nil, nil, nil, nil, nil
function setmetatable(value,metatable)
    if metatable and (rawGet(metatable,"__gc") or rawGet(metatable,"__close")) then
        error("Lua finalizers are unavailable in scenarios")
    end
    return rawMeta(value,metatable)
end

-- Limit library calls which allocate/iterate in a single native invocation.
-- Operator concatenation is guarded by the VM instruction hook.
local limit = 1024 * 1024
local rep, concat, move, nativeUnpack = string.rep, table.concat, table.move, table.unpack
local format, gsub, match, find, gmatch = string.format, string.gsub, string.match, string.find, string.gmatch
local insert,remove,sort,byte=table.insert,table.remove,table.sort,string.byte
local function bound(n)
    assert(n <= limit, "Lua string exceeds the 1 MB limit")
end
function string.rep(s, n, sep)
    bound(math.max(0, n) * (#s + #(sep or "")))
    return rep(s, n, sep)
end
function string.format(f, ...)
    bound(#f)
    local estimate = #f * 100
    local args = rawPack(...)
    for i=1,args.n do
        if type(args[i]) == "string" then estimate = estimate + #args[i] * 2 end
    end
    bound(estimate)
    return format(f, ...)
end
function table.concat(t, sep, i, j)
    i, j, sep = i or 1, j or #t, sep or ""
    assert(j-i < 32768, "Lua table operation exceeds its limit")
    local total = 0
    for n=i,j do
        local item=t[n]
        total=total+(type(item)=="string" and #item or 32)+#sep
        bound(total)
    end
    return concat(t, sep, i, j)
end
function table.move(a, f, e, t, dest)
    assert(e-f < 32768, "Lua table operation exceeds its limit")
    return move(a,f,e,t,dest)
end
function table.insert(t,...)
    assert(#t<32768,"Lua table operation exceeds its limit")
    return insert(t,...)
end
function table.remove(t,...)
    assert(#t<32768,"Lua table operation exceeds its limit")
    return remove(t,...)
end
function table.sort(t,...)
    assert(#t<32768,"Lua table operation exceeds its limit")
    return sort(t,...)
end
function string.byte(s,i,j)
    i,j=i or 1,j or i or 1
    assert(j-i<8192,"Lua byte operation exceeds its limit")
    return byte(s,i,j)
end
function table.unpack(a,i,j)
    i,j=i or 1,j or #a
    assert(j-i < 4096, "Lua table unpack exceeds its limit")
    return nativeUnpack(a,i,j)
end
unpack=table.unpack
local function patternCheck(s,p)
    assert(#p <= 256, "Lua pattern is too large")
    local repeats=0
    for i=1,#p do
        local ch=p:sub(i,i)
        if ch=="*" or ch=="+" or ch=="-" or ch=="?" then repeats=repeats+1 end
    end
    if repeats>1 then
        assert(#s <= 48 or repeats <= 2 and #s <= 2048, "Lua pattern operation exceeds its complexity limit")
    elseif repeats>0 then
        assert(#s <= 8192, "Lua pattern operation exceeds its complexity limit")
    end
end
function string.match(s,p,i) patternCheck(s,p); return match(s,p,i) end
function string.find(s,p,i,plain)
    if not plain then patternCheck(s,p) else assert(#s<=limit and #p<=4096,"Lua string search exceeds its limit") end
    return find(s,p,i,plain)
end
function string.gmatch(s,p) patternCheck(s,p); return gmatch(s,p) end
function string.gsub(s,p,repl,n)
    patternCheck(s,p)
    n=math.min(n or (#s+1),#s+1)
    if n<0 then n=0 end
    if type(repl)=="string" or type(repl)=="number" then
        local replacement=tostring(repl)
        if find(replacement,"%",1,true) then
            bound(#s+n*(#replacement+#s))
        else bound(#s+n*#replacement) end
        return gsub(s,p,repl,n)
    end
    local total=0
    return gsub(s,p,function(...)
        local value
        if type(repl)=="function" then value=repl(...)
        elseif type(repl)=="table" then value=repl[(...)]
        else error("invalid replacement") end
        total=total+(type(value)=="string" and #value or 32)
        bound(total+#s)
        return value
    end,n)
end
string.dump=nil
function random(a,b)
    if a==nil then return host("random") end
    if b==nil then b=a; a=0 end
    return a+(b-a)*host("random")
end
function irandom(a,b)
    if b==nil then b=a; a=1 end
    a,b=math.ceil(a),math.floor(b)
    assert(a<=b, "invalid random interval")
    return a+math.floor(host("random")*(b-a+1))
end
math.random=function(a,b) if not a then return random() end; return irandom(a,b) end
math.randomseed=function(n) host("seed",n) end
math.pow=math.pow or function(x,y) return x^y end
math.atan2=math.atan2 or math.atan
math.mod=math.mod or math.fmod
function _(a,b,c,d)
    if type(a)=="number" then if d==nil then return a==1 and b or c end;return a==1 and c or d end
    return b or a
end
function print(...)
    local parts={}
    for i=1,select("#",...) do parts[i]=rawTostring(select(i,...)) end
    host("write","print",table.concat(parts,"\t"))
end

log=print
local ids, handles, methods, callbacks = {},{}, {},{}
local auxiliaryEntities=rawMeta({}, {__mode="k"})
-- Lua's hash-table order is unspecified and seeded independently for each
-- native VM. Give ordinary pairs iteration a stable order so identical
-- mission seeds and checkpoint replays consume their world inputs equally.
local keyOrder={number=1,string=2,boolean=3,table=4,["function"]=5,userdata=6,thread=7}
local ordinals=rawMeta({}, {__mode="k"})
local nextOrdinal=0
local function ordinal(key)
    if not ordinals[key] then nextOrdinal=nextOrdinal+1;ordinals[key]=nextOrdinal end
    return ordinals[key]
end
local function stableLess(a,b)
    local ta,tb=rawType(a),rawType(b)
    if ta~=tb then return (keyOrder[ta] or 9)<(keyOrder[tb] or 9) end
    if ta=="number" or ta=="string" then return a<b end
    if ta=="boolean" then return not a and b end
    if ids[a] or ids[b] or auxiliaryEntities[a] or auxiliaryEntities[b] then
        local aa=ids[a] or (auxiliaryEntities[a] and "aux-"..auxiliaryEntities[a]) or ""
        local bb=ids[b] or (auxiliaryEntities[b] and "aux-"..auxiliaryEntities[b]) or ""
        return aa<bb
    end
    return ordinal(a)<ordinal(b)
end
function pairs(t)
    local mt=getmetatable(t)
    if rawType(mt)=="table" and mt.__pairs then return rawPairs(t) end
    local keys={}
    for key in rawPairs(t) do keys[#keys+1]=key end
    table.sort(keys,stableLess)
    local i=0
    return function()
        while true do
            i=i+1
            local key=keys[i]
            if key==nil then return nil end
            local value=t[key]
            if value~=nil then return key,value end
        end
    end,t,nil
end
local components = {}
local positionCache,sizeCache={},{}
local componentProxy,replaceAllComponents
local gmCallbacks,gmCounter,gmClick,newPlayer = {},0,nil,nil
local scripts,scriptCounter,scriptByEnv = {},0,{}
local replies,replyCounter,activeCommsShip,activeCommsKey = {},0,nil,nil
local base = {}
local activeEnvironment = root
local threads,pendingThreads={},{}
local function resumeThread(record,...)
    local previous=activeEnvironment;activeEnvironment=record.env
    local ok,message=nativeCoroutine.resume(record.thread,...)
    activeEnvironment=previous
    if not ok then host("write","callbackError","thread",rawTostring(message));return false end
    return nativeCoroutine.status(record.thread)~="dead"
end
function startThread(fn)
    assert(rawType(fn)=="function","Thread requires a function")
    assert(#threads+#pendingThreads<128,"Too many Lua mission threads")
    local record={thread=nativeCoroutine.create(fn),env=activeEnvironment}
    if resumeThread(record) then pendingThreads[#pendingThreads+1]=record end
end
function yield() return nativeCoroutine.yield() end
local function advanceThreads(delta)
    for _,record in rawIpairs(pendingThreads) do threads[#threads+1]=record end
    pendingThreads={}
    local remaining={}
    for _,record in rawIpairs(threads) do
        if resumeThread(record,delta) then remaining[#remaining+1]=record end
    end
    threads=remaining
end
local function entityId(o) return ids[o] end
local function write(name,o,...) host("write",name,entityId(o),...) end
local function read(name,o,...) return host("read",name,entityId(o),...) end
local function primitive(o)
    if rawType(o)=="table" then return entityId(o) end
    return o
end
local function handle(id)
    if id==nil then return nil end
    if handles[id] then return handles[id] end
    local obj={}
    ids[obj]=id
    handles[id]=obj
    local mt={__metatable="EmptyEpsilon entity",__tostring=function() return "entity: "..id end}
    mt.__index=function(self,key)
        if key=="typeName" then return read("getClassName",self) end
        if key=="components" then return componentProxy(self) end
        return methods[key]
    end
    mt.__newindex=function(self,key,value)
        if key=="components" then replaceAllComponents(self,value)
        else rawSet(self,key,value) end
    end
    return rawMeta(obj,mt)
end
${componentProxySource}
local function handlesOf(list)
    local result={}
    for i,id in rawIpairs(list or {}) do result[i]=handle(id) end
    return result
end
__default_cpu_ship_faction="Kraylor"
__default_player_ship_faction="Human Navy"
__default_station_faction="Independent"
local callsignIndex,callsignLength,callsignPool=1,0,{}
function generateRandomCallSign(prefix)
    if prefix==nil then
        if #callsignPool==0 then
            callsignLength=callsignLength+1
            for i=1,26 do callsignPool[#callsignPool+1]=string.char(i+64) end
            for j=2,callsignLength do
                local nextPool={}
                for _,a in ipairs(callsignPool) do
                    for i=1,26 do nextPool[#nextPool+1]=a..string.char(i+64) end
                end
                callsignPool=nextPool
            end
        end
        local index=irandom(1,#callsignPool)
        prefix=table.remove(callsignPool,index)
    end
    callsignIndex=callsignIndex+irandom(1,3)
    if callsignIndex>999 then callsignIndex=callsignIndex-999 end
    return string.format("%s%i",prefix,callsignIndex)
end
local function make(kind)
    local obj=handle(host("spawn",kind))
    if kind=="PlayerSpaceship" or kind=="CpuShip" or kind=="SpaceStation" then
        write("setRotation",obj,random(0,360))
        write("setCallSign",obj,generateRandomCallSign(kind=="SpaceStation" and "DS" or nil))
        local faction=kind=="CpuShip" and __default_cpu_ship_faction or kind=="PlayerSpaceship" and __default_player_ship_faction or __default_station_faction
        write("setFaction",obj,faction)
    elseif kind=="Asteroid" or kind=="VisualAsteroid" then
        local z,size,model,rotation,spin
        if kind=="Asteroid" then z=random(-50,50)
        else z=random(300,800);if random(0,100)<50 then z=-z end end
        size=random(110,130);model=irandom(1,10);rotation=random(0,360);spin=random(.1,.8)
        write("initializeAsteroid",obj,model,z,size,rotation,spin)
    elseif kind=="Nebula" then
        write("setRotation",obj,random(0,360))
        write("initializeNebula",obj,irandom(1,3))
    elseif kind=="Planet" or kind=="WarpJammer" then
        write("setRotation",obj,random(0,360))
    elseif kind=="Artifact" then
        write("setRotation",obj,random(0,360))
        write("initializeArtifact",obj,"artifact"..irandom(1,8))
    elseif kind=="ScanProbe" then
        write("initializeProbe",obj,({"SensorBuoyMKI","SensorBuoyMKII","SensorBuoyMKIII"})[irandom(1,3)])
    end
    return obj
end
function createEntity() return make("Entity") end
function getLuaEntityFunctionTable() return methods end
local legacyEntityTables=false
function type(value) if (entityId(value) or auxiliaryEntities[value]) and not legacyEntityTables then return "userdata" end;return rawType(value) end
for _,kind in rawIpairs({"PlayerSpaceship","CpuShip","SpaceStation","Asteroid","VisualAsteroid","Nebula","BlackHole","WormHole",
 "Mine","Planet","Artifact","SupplyDrop","WarpJammer","Zone","ScanProbe","ElectricExplosionEffect","ExplosionEffect","BeamEffect","Missile","PlayerShip"}) do
    root[kind]=function() return make(kind=="PlayerShip" and "PlayerSpaceship" or kind) end
end
function getPlayerShip(index) return handle(host("read","player",index or -1)) end
function getPlayerShipCount() return #host("read","players") end
function getPlayerShipByIndex(index) return handle(host("read","player",index)) end
function getAllObjects() return handlesOf(host("read","objects")) end
function getObjectsInRadius(x,y,r) return handlesOf(host("read","objectsInRadius",x,y,r)) end
function getObjectsInRange(x,y,r) return getObjectsInRadius(x,y,r) end
function getEnemiesInRadiusFor(obj,r) return handlesOf(read("getEnemiesInRange",obj,r)) end
function getEntitiesWithComponent(component) return handlesOf(host("read","withComponent",component)) end
function getScenarioSetting(key) return host("read","setting",key) end
function getScenarioVariation() return getScenarioSetting("variation") end
function getScenarioTime() return host("read","time") end
function getScenarioName() return host("read","scenarioName") end
function getFactionInfo(name) return name end
function getFactionList() return host("read","factions") end
function getShipTemplateList() return host("read","templateNames") end
function getGMSelection() return handlesOf(host("read","gmSelection")) end
function getActivePlayerShips() return handlesOf(host("read","players")) end
function allowNewPlayerShips(v) if v~=nil then host("write","allowNewPlayerShips",v) end; return host("read","allowNewPlayerShips") end
function onNewPlayerShip(cb) newPlayer=cb end
function globalMessage(message,timeout) host("write","message",rawTostring(message),timeout) end
function setBanner(message) host("write","banner",rawTostring(message)) end
function setDefaultSkybox(name) host("write","skybox",name) end
function pauseGame() host("write","scriptPause",true) end
function unpauseGame() host("write","scriptPause",false) end
function isGamePaused() return host("read","scriptPaused") end
function shutdownGame() host("write","scriptShutdown") end
function setScenario(filename,options)
    local args={}
    if rawType(options)=="string" then args={"variation",options}
    elseif rawType(options)=="table" then
        for key,value in pairs(options) do
            assert(#args<128,"Too many scenario settings")
            args[#args+1]=rawTostring(key);args[#args+1]=rawTostring(value)
        end
    end
    host("write","nextScenario",filename,rawUnpack(args))
end
function victory(faction) host("write","victory",faction) end
function addGMMessage(message) host("write","gmMessage",rawTostring(message)) end
function addGMFunction(label,cb)
    gmCounter=gmCounter+1
    gmCallbacks[gmCounter]=cb
    host("write","gmAdd",gmCounter,label)
end
function removeGMFunction(label)
    host("write","gmRemove",label)
end
function clearGMFunctions()
    gmCallbacks={}
    host("write","gmClear")
end
function onGMClick(cb) gmClick=cb; host("write","gmClick",cb~=nil) end
function setCommsMessage(text)
    if not activeCommsShip then return end
    host("write","commsMessage",activeCommsShip,rawTostring(text))
    replies[activeCommsKey]={}
end
function addCommsReply(label,cb)
    if not activeCommsShip then return end
    replyCounter=replyCounter+1
    local id="legacy-reply-"..replyCounter
    replies[activeCommsKey]=replies[activeCommsKey] or {}
    replies[activeCommsKey][id]=cb
    host("write","commsReply",activeCommsShip,id,label)
end
function getEEVersion() return 20261218 end
function getGameLanguage() return "en" end
function hasPlayerCrewAtPosition(entity,position) return entity:hasPlayerAtPosition(position) end
function transferPlayersFromShipToShip(source,target,position) if position then source:transferPlayersAtPositionToShip(position,target) else source:transferPlayersToShip(target) end end
function getSectorName(x,y) return host("read","sector",x,y) end
function getSectorCoordinates(name) return host("read","sectorCoordinates",name) end
function getGameTime() return getScenarioTime() end
function isPerSystemDamageUsed() return host("read","rule","systemDamage") end
function areBeamShieldFrequenciesUsed() return host("read","rule","frequencies") end
function playSoundFile(filename) host("write","sound",filename) end
function isInsideZone(x,y,zone) return host("read","insideZone",entityId(zone),x,y) end
function isRadarBlockedFrom(source,target,range) return host("read","radarBlocked",entityId(target),source[1],source[2],range) end
function beamVsShieldFrequencyDamageFactor(beam,shield) return host("catalog","frequencyDamage",beam,shield) end
local function jsonTokens(value,tokens,seen,depth)
    assert(depth<32 and #tokens<16000,"Lua JSON exceeds its size limit")
    local kind=rawType(value)
    if kind=="table" and not entityId(value) then
        assert(not seen[value],"Cyclic Lua JSON table")
        seen[value]=true
        local first=#tokens+1
        tokens[first]="table";tokens[first+1]=0
        local count=0
        for key,entry in rawPairs(value) do
            local t=rawType(key)
            if t~="string" and t~="number" and t~="boolean" then key="?" end
            count=count+1;tokens[#tokens+1]=key
            jsonTokens(entry,tokens,seen,depth+1)
        end
        tokens[first+1]=count
        seen[value]=nil
    elseif kind=="string" or kind=="boolean" or kind=="number" and value==value and value~=math.huge and value~=-math.huge then
        tokens[#tokens+1]="value";tokens[#tokens+1]=value
    else tokens[#tokens+1]="nil" end
end
local function unpackJSON(data)
    if data[1]=="value" then return data[2] end
    if data[1]=="table" then
        local result={}
        for _,entry in rawIpairs(data[2]) do result[entry[1]]=unpackJSON(entry[2]) end
        return result
    end
end
function toJSON(...)
    local result={}
    for i=1,select("#",...) do
        local tokens={};jsonTokens((select(i,...)),tokens,{},0)
        result[i]=host("catalog","jsonEncode",rawUnpack(tokens))
    end
    return rawUnpack(result,1,select("#",...))
end
function fromJSON(...)
    local result={}
    for i=1,select("#",...) do result[i]=unpackJSON(host("catalog","jsonDecode",(select(i,...)))) end
    return rawUnpack(result,1,select("#",...))
end
function getScanningComplexity() return host("read","rule","scanning") end
function getHackingDifficulty() return host("read","rule","hackingDifficulty") end
function getHackingGames() return host("read","rule","hackingGames") end
function isTacticalRadarAllowed() return host("read","rule","tacticalRadar") end
function isLongRangeRadarAllowed() return host("read","rule","longRangeRadar") end
function isStrategicMapAllowed() return host("read","rule","strategicMap") end
function getPlayersInfo(ship)
    local rows=read("crewInfo",ship)
    local result={}
    for _,row in rawIpairs(rows) do result[#result+1]={name=row[1],positions=row[2]} end
    return result
end
function applyDamageToEntity(target,amount,info)
    info=info or {}
    write("applyDamage",target,amount,entityId(info.instigator),info.type,info.x,info.y,info.frequency,info.system_target)
end
function commsSwitchToGM()
    if activeCommsShip then host("write","commsToGM",activeCommsShip);replies[activeCommsKey]=nil end
end
function destroyScript()
    local script=scriptByEnv[activeEnvironment]
    if script then script.valid=false;scripts[script.id]=nil;scriptByEnv[activeEnvironment]=nil end
end

function methods:isValid() return read("isValid",self) end
local destroying={}
function methods:destroy()
    if self:isValid() and not destroying[self] then
        destroying[self]=true
        local c=callbacks[entityId(self)]
        if c and c.destroyed then
            local ok,message=protectedCall(c.destroyed,self)
            if not ok then host("write","callbackError","destroyed",rawTostring(message)) end
        end
        write("destroy",self)
        destroying[self]=nil
    end
end
function methods:setTemplate(name)
    write("setTemplate",self,name)
    sizeCache[self]=nil
    if read("hasShieldsForFrequency",self) then write("setShieldsFrequency",self,irandom(0,20)) end
    if read("hasBeamForFrequency",self) then write("setBeamFrequency",self,irandom(0,20)) end
    if read("markPlayerReady",self) and newPlayer then newPlayer(self) end
    return self
end
methods.setShipTemplate=methods.setTemplate
function methods:getObjectsInRange(range) return handlesOf(read("getObjectsInRange",self,range)) end
function methods:areEnemiesInRange(range) return read("areEnemiesInRange",self,range) end
function methods:getFactionId()
    local name=read("getFaction",self)
    return name and getFactionInfo(name)
end
function methods:getLocaleFaction() return read("getFaction",self) end
methods.setFactionId=function(self,faction)
    if rawType(faction)=="table" then faction=faction.components.faction_info.name end
    write("setFaction",self,faction); return self
end
function methods:isFriendly(target) return read("isFriendly",self,entityId(target)) end
function methods:isEnemy(target) return read("isEnemy",self,entityId(target)) end
function methods:getOrderTarget() return handle(read("getOrderTarget",self)) end
function methods:getDockedWith() return handle(read("getDockedWith",self)) end
function methods:getTarget()
    local value,y=read("getTarget",self)
    if type(value)=="number" then return value,y end
    return handle(value)
end
function methods:isFullyScannedBy(target) return read("isFullyScannedBy",self,entityId(target)) end
function methods:isFriendOrFoeIdentifiedBy(target) return read("isFriendOrFoeIdentifiedBy",self,entityId(target)) end
function methods:transferPlayersToShip(target) write("transferPlayersToShip",self,entityId(target)); return self end
function methods:transferPlayersAtPositionToShip(position,target) write("transferPlayersToShip",self,entityId(target),position); return self end
function methods:setSource(source,x,y,z) write("setSource",self,entityId(source),x,y,z); return self end
function methods:explode()
    local x,y=self:getPosition()
    local blast=ExplosionEffect():setPosition(x,y)
    write("copyExplosionStyle",blast,entityId(self))
    self:destroy()
    return self
end
function methods:getOwner() return handle(read("getOwner",self)) end
function methods:setOwner(owner) write("setOwner",self,entityId(owner)); return self end
function methods:setTarget(x,y,z,w) write("setTarget",self,primitive(x),y,z,w); return self end
methods.getEnergyLevel=methods.getEnergy
function methods:isDocked(target) return read("isDocked",self,entityId(target)) end
function methods:takeReputationPoints(amount) return read("takeReputationPoints",self,amount) end
function methods:orderDock(target) write("orderDock",self,entityId(target)); return self end
function methods:orderAttack(target) write("orderAttack",self,entityId(target)); return self end
function methods:orderDefendTarget(target) write("orderDefendTarget",self,entityId(target)); return self end
function methods:orderFlyFormation(target,x,y) write("orderFlyFormation",self,entityId(target),x,y); return self end
function methods:orderRetreat(target) write("orderRetreat",self,entityId(target)); return self end
function methods:sendCommsMessage(target,text) return read("sendCommsMessage",self,entityId(target),text) end
methods.sendCommsMessageNoLog=methods.sendCommsMessage
function methods:openCommsTo(target) return read("openCommsTo",self,entityId(target)) end
function methods:isScannedBy(target) return read("isScannedBy",self,entityId(target)) end
function methods:commandSetTarget(target) write("commandSetTarget",self,entityId(target)); return self end
function methods:commandFireTubeAtTarget(index,target) write("commandFireTubeAtTarget",self,index,entityId(target)); return self end
function methods:commandSetScienceLink(target) write("commandSetScienceLink",self,entityId(target)); return self end
function methods:commandDock(target,bay) write("commandDock",self,entityId(target),bay); return self end
function methods:setHangar(style,limit)
    write("setHangar",self,style,limit)
    sizeCache[self]=nil
    return self
end
local hangarJSON=toJSON
function methods:setHangarManualEntry(enabled) write("setHangarManualEntry",self,enabled); return self end
function methods:getHangarManualEntry() return read("getHangarManualEntry",self) end
function methods:setHangarField(style) write("setHangarField",self,style); return self end
function methods:getHangarField() return read("getHangarField",self) end
function methods:setHangarCrew(crew) write("setHangarCrew",self,hangarJSON(crew)); return self end
function methods:queueHangarEvent(kind)
    write("queueHangarEvent",self,kind)
    return read("getHangarEventResult",self)
end
function methods:clearHangarEvents()
    write("clearHangarEvents",self)
    return read("getHangarEventResult",self)
end
function methods:getHangarEventQueue() return read("getHangarEventQueue",self) end
function methods:setHangarTraffic(mode,opts)
    local config={}
    for k,v in rawPairs(opts or {}) do
        if k=="destinations" then
            config[k]={}
            for i,o in rawIpairs(v) do config[k][i]=assert(entityId(o),"Invalid destination") end
        else config[k]=v end
    end
    write("setHangarTraffic",self,mode,hangarJSON(config))
    return self
end
function methods:getHangarTraffic() return read("getHangarTraffic",self) end
function methods:getHangarShips() return handlesOf(read("getHangarShips",self)) end
function methods:scheduleHangarShip(ship,stops)
    local route={}
    for i,s in rawIpairs(stops) do
        route[i]={dock=s.dock and assert(entityId(s.dock),"Invalid dock"),x=s.x,y=s.y,stay=s.stay}
    end
    write("scheduleHangarShip",self,entityId(ship),hangarJSON(route))
    return self
end
function methods:cancelHangarRoute() write("cancelHangarRoute",self); return self end
function methods:getHangar() return read("getHangar",self) end
function methods:getHangarApproach() return read("getHangarApproach",self) end
function methods:getHangarPhase() return read("getHangarPhase",self) end
function methods:getHangarBay() return read("getHangarBay",self) end
function methods:getFreeHangarBays(target) return read("getFreeHangarBays",self,entityId(target)) end
function methods:canEnterHangar(target,bay) return read("canEnterHangar",self,entityId(target),bay) end
function methods:parkInHangar(target,bay)
    write("parkInHangar",self,entityId(target),bay)
    positionCache[self]=nil
    return self
end
function methods:commandOpenTextComm(target) write("commandOpenTextComm",self,entityId(target)); return self end
function methods:commandScan(target) write("commandScan",self,entityId(target)); return self end
function methods:setOrbit(target,period) write("setOrbit",self,entityId(target),period); return self end
function methods:isInside(target) return read("isInside",self,entityId(target)) end
function methods:setCommsFunction(cb)
    local id=entityId(self); callbacks[id]=callbacks[id] or {}; callbacks[id].comms=cb
    write("setCommsFunction",self,cb~=nil)
    return self
end
function methods:setCommsScript(name) write("setCommsScript",self,name); return self end
local eventNames={onDestroyed="destroyed",onDestruction="destruction",onTakingDamage="damage",onTakingShieldDamage="shieldDamage",
    onScan="scan",onScanCompleted="scan",onScanInitiated="scanStarted",onScanCancelled="scanCancelled",onCollision="collision",onPlayerCollision="playerCollision",onArrival="arrival",onExpiration="expiration",onProbeLaunch="probeLaunch",onProbeLink="probeLink",onProbeUnlink="probeUnlink",onMissileLaunch="missileLaunch",
    onPickUp="pickup",onPickup="pickup",onTeleportation="teleport"}
for name,event in rawPairs(eventNames) do
    methods[name]=function(self,fn)
        local id=entityId(self); callbacks[id]=callbacks[id] or {}; callbacks[id][event]=fn
        write("registerCallback",self,event,fn~=nil)
        if event=="collision" or event=="playerCollision" then
            local other=event=="collision" and "playerCollision" or "collision"
            callbacks[id][other]=nil;write("registerCallback",self,other,false)
        end
        if event=="pickup" then write("allowPickup",self,true) end
        return self
    end
end
function methods:setPoints(...)
    local values=rawPack(...)
    if type(values[1])=="table" then values=values[1]; values.n=#values end
    write("setPoints",self,rawUnpack(values,1,values.n)); positionCache[self]=nil; return self
end
local customCallbacks={}
local function setCustom(self,kind,position,id,label,cb,order)
    local shipId=entityId(self)
    id=rawTostring(id)
    assert(#id<=120,"Custom control identifier exceeds its size limit")
    customCallbacks[shipId]=customCallbacks[shipId] or {}
    customCallbacks[shipId][id]={kind=kind,callback=cb}
    if rawType(position)=="table" then
        assert(#position>0 and #position<=16,"Invalid custom control positions")
        write(kind,self,position[1],id,label,order or 0,rawUnpack(position,2,#position))
    else write(kind,self,position,id,label,order or 0) end
    return self
end
function methods:addCustomButton(position,id,label,cb,order)
    return setCustom(self,"addCustomButton",position,id,label,cb,order)
end
function methods:addCustomMessage(position,id,message)
    return setCustom(self,"addCustomMessage",position,id,message,nil,0)
end
function methods:addCustomMessageWithCallback(position,id,message,cb)
    return setCustom(self,"addCustomMessage",position,id,message,cb,0)
end
function methods:addCustomInfo(position,id,label,order)
    return setCustom(self,"addCustomInfo",position,id,label,nil,order)
end
function methods:removeCustom(id)
    local shipId=entityId(self)
    id=rawTostring(id)
    if customCallbacks[shipId] then customCallbacks[shipId][id]=nil end
    write("removeCustom",self,id)
    return self
end
function setPlayerShipCustomFunction(ship,kind,name,caption,positions,callback,order)
    local action=({button="addCustomButton",info="addCustomInfo",message="addCustomMessage"})[kind]
    assert(action,"Unknown custom function type")
    return setCustom(ship,action,positions,name,caption,callback,order)
end
function removePlayerShipCustomFunction(ship,name) return ship:removeCustom(name) end
function addEntryToShipsLog(ship,text,color) if rawType(color)=="table" then return ship:addToShipLog(text,rawUnpack(color)) else return ship:addToShipLog(text,color) end end
local setters = [[commandActivateSelfDestruct commandCancelSelfDestruct commandConfirmDestructCode commandCombatManeuverBoost commandCombatManeuverStrafe setSelfDestructDamage setSelfDestructSize setPosition setRotation setHeading setCallSign setName setTypeName setFaction setAI orderIdle orderRoaming orderRoamingAt orderStandGround orderDefendLocation orderFlyTowards orderFlyTowardsBlind
 setSize setAvoidanceRadius setModel setDescription setDescriptions setDescriptionForScanState setScanned setScannedByFaction setScanState setScanStateByFaction setScanningParameters setRadarSignatureInfo
 setHull setHullMax setCanBeDestroyed setShields setShieldsMax setFrontShield setFrontShieldMax setRearShield setRearShieldMax setShieldsActive setShieldsFrequency setShieldStyle setExplosionStyle setBeamFrequency setEnergy setMaxEnergy setWeaponStorage setWeaponStorageMax
 setImpulseMaxSpeed setRotationMaxSpeed setAcceleration setCombatManeuver setWarpDrive setWarpSpeed setJumpDrive setJumpDriveRange setJumpDriveCharge setSystemHealth setSystemHealthMax setSystemPower setSystemCoolant setSystemHeat setSystemHackedLevel setSystemPowerRate setSystemCoolantRate setSystemHeatRate setSystemPowerFactor
 setBeamWeapon setBeamWeaponTurret setBeamWeaponTexture setBeamWeaponEnergyPerFire setBeamWeaponHeatPerFire setBeamWeaponArcColor setBeamWeaponDamageType setWeaponTubeCount setWeaponTubeDirection setTubeSize setTubeLoadTime weaponTubeAllowMissle weaponTubeDisallowMissle setWeaponTubeExclusiveFor
 setLifetime setSpeed setMissileSize setTexture setDuration setRing setBeamFireSound setBeamFireSoundPower setRadarTraceColor setRadarTraceScale setRadarTraceIcon setSpin setScanProbeCount setScanProbeCountMax setMaxScanProbeCount setEnergyLevel setEnergyLevelMax setRepairCrewCount setMaxCoolant setLongRangeRadarRange setShortRangeRadarRange setCanScan setCanHack setCanDock setCanCombatManeuver setCanSelfDestruct setCanLaunchProbe setSharesEnergyWithDocked setRepairDocked setRestocksScanProbes setRestocksMissilesDocked
 setPlanetRadius setDistanceFromMovementPlane setAxialRotationTime setPlanetSurfaceTexture setPlanetCloudTexture setPlanetAtmosphereTexture setPlanetAtmosphereColor setPlanetCloudRadius setTargetPosition setRange setColor setLabel setLocalSkybox setOnRadar setRadarTrace setImpulseSoundFile
 setReputationPoints addReputationPoints addToShipLog addWaypoint removeWaypoint addBroadcast allowPickup setScanningCapability setEnergySupply setWeaponStorageSupply setScanningComplexity setScanningChannelDepth setImage setLongDescription
 commandTargetRotation commandImpulse commandWarp commandJump commandAbortJump commandSetShields commandSetMainScreenSetting commandMainScreenSetting commandMainScreenOverlay commandAnswerCommHail commandSendComm commandSendCommPlayer commandLaunchProbe commandClearScienceLink commandSetSystemPowerRequest commandSetSystemCoolantRequest commandUndock commandAbortDock commandCloseTextComm commandSetAlertLevel
 commandAddWaypoint commandRemoveWaypoint commandMoveWaypoint commandCombatManeuver commandLoadTube commandUnloadTube commandFireTube commandSetBeamFrequency commandSetShieldFrequency commandSetBeamSystemTarget setAutoCoolant setAutoRepair setControlCode setAutoCoolantEnabled setAutoRepairEnabled commandSetAutoRepair commandSetAutoCoolant setCanSendProbe setCanLaunchProbes commandSetAnalysisLink]]
for name in gmatch(setters,"%S+") do
    methods[name]=function(self,...) write(name,self,...); return self end
end
local getters=[[getSelfDestructDamage getSelfDestructSize getPosition getRotation getHeading getCallSign getName getTypeName getFaction getOrder getOrderTargetLocation getSectorName getVelocity getAngularVelocity getLifetime getSpeed getMissileSize getSpin getSize getAvoidanceRadius getDescription getLabel
 isScanned isScannedByFaction isFullyScanned isFullyScannedByFaction isFriendOrFoeIdentifiedByFaction isFriendOrFoeIdentified getHull getHullMax getCanBeDestroyed getEnergyLevel getEnergyLevelMax isCommsInactive isCommsOpening isCommsBeingHailed isCommsBeingHailedByGM isCommsScriptOpen isCommsChatOpen isCommsChatOpenToGM isCommsChatOpenToPlayer hasPlayerAtPosition getScanProbeCount getScanProbeCountMax getMaxScanProbeCount getShieldLevel getShieldCount getShieldMax getFrontShield getFrontShieldMax getRearShield getRearShieldMax getShieldsActive getShieldsFrequency getShieldStyle getExplosionStyle getBeamFrequency getBeamSystemTargetName getBeamSystemTarget
 getEnergy getMaxEnergy getWeaponStorage getWeaponStorageMax getImpulseMaxSpeed getRotationMaxSpeed getAcceleration hasWarpDrive getWarpSpeed hasJumpDrive getJumpDriveCharge getJumpDelay hasSystem getSystemHealth getSystemHealthMax getSystemPower getSystemCoolant getSystemHeat getSystemHackedLevel getSystemPowerRate getSystemCoolantRate getSystemHeatRate getSystemPowerFactor
 getBeamWeaponArc getBeamWeaponDirection getBeamWeaponRange getBeamWeaponCycleTime getBeamWeaponDamage getBeamWeaponTurretArc getBeamWeaponTurretDirection getBeamWeaponTurretRotationRate getBeamWeaponEnergyPerFire getBeamWeaponHeatPerFire
 getWeaponTubeCount getWeaponTubeLoadType getWeaponTubeStatus getTubeSize getTubeLoadTime getRepairCrewCount getMaxCoolant getLongRangeRadarRange getShortRangeRadarRange getCanScan getCanHack getCanDock getCanCombatManeuver getCanSelfDestruct getCanLaunchProbe
 getSharesEnergyWithDocked getRepairDocked getRestocksScanProbes getRestocksMissilesDocked getPlanetRadius getCollisionSize getTargetPosition getRange getReputationPoints getWaypoint getWaypointCount getWaypointID getDockingState getAlertLevel getRadarSignatureGravity getRadarSignatureElectrical getRadarSignatureBiological scanningComplexity scanningChannelDepth]]
for name in gmatch(getters,"%S+") do methods[name]=function(self,...) return read(name,self,...) end end
for _,name in rawIpairs({"commandTargetRotation","commandImpulse","commandWarp","commandJump","commandAbortJump","commandSetTarget","commandLoadTube","commandUnloadTube","commandFireTube","commandFireTubeAtTarget","commandSetShields","commandMainScreenSetting","commandMainScreenOverlay","commandScan","commandSetSystemPowerRequest","commandSetSystemCoolantRequest","commandDock","commandUndock","commandAbortDock","commandOpenTextComm","commandCloseTextComm","commandAnswerCommHail","commandSendComm","commandSendCommPlayer","commandSetAutoRepair","commandSetBeamFrequency","commandSetBeamSystemTarget","commandSetShieldFrequency","commandAddWaypoint","commandRemoveWaypoint","commandMoveWaypoint","commandActivateSelfDestruct","commandCancelSelfDestruct","commandConfirmDestructCode","commandCombatManeuverBoost","commandCombatManeuverStrafe","commandLaunchProbe","commandSetScienceLink","commandClearScienceLink","commandSetAlertLevel"}) do
    root[name]=function(ship,...) if ship and methods[name] then methods[name](ship,...) end end
end
function methods:setFaction(name)
    if name~=nil and not getFactionInfo(name) then print("Failed to find faction: "..rawTostring(name));name=nil end
    write("setFaction",self,name);return self
end
function methods:getFactionId()
    local name=read("getFaction",self)
    return name and getFactionInfo(name) or nil
end
function methods:setFactionId(faction)
    return self:setFaction(faction and faction.components.faction_info.name or nil)
end
function methods:getLocaleFaction()
    local faction=self:getFactionId()
    return faction and faction.components.faction_info.locale_name or nil
end
function methods:allowPickup(enabled)
    local id=entityId(self)
    if callbacks[id] then callbacks[id].pickup=nil end
    write("registerCallback",self,"pickup",false);write("allowPickup",self,enabled);return self
end
for _,name in rawIpairs({"setScannedByFaction","setScanStateByFaction"}) do
    methods[name]=function(self,faction,...)
        if getFactionInfo(faction) then write(name,self,faction,...) end
        return self
    end
end
for _,name in rawIpairs({"isScannedByFaction","isFullyScannedByFaction","isFriendOrFoeIdentifiedByFaction"}) do
    methods[name]=function(self,faction)
        return getFactionInfo(faction)~=nil and read(name,self,faction) or false
    end
end
function methods:addToShipLog(message,color,...)
    if rawType(color)=="table" then write("addToShipLog",self,message,rawUnpack(color))
    else write("addToShipLog",self,message,color,...) end
end
function methods:commandSetAnalysisLink(target) return self:commandSetScienceLink(target) end
function methods:takeDamage(amount,kind,x,y) write("takeDamage",self,amount,kind,x,y); return self end
-- Geometry generation repeatedly compares stationary contacts in one callback.
-- Cache successful reads until the next simulation event, and keep writes in sync.
function methods:setPosition(x,y)
    write("setPosition",self,x,y)
    positionCache[self]={math.max(-100000000,math.min(100000000,x)),math.max(-100000000,math.min(100000000,y))}
    return self
end
function methods:getPosition()
    local pair=positionCache[self]
    if not pair then
        local x,y=read("getPosition",self); pair={x,y}; positionCache[self]=pair
    end
    return pair[1],pair[2]
end
function methods:setSize(size)
    write("setSize",self,size); sizeCache[self]=nil; return self
end
for _,name in rawIpairs({"setModel","setPlanetRadius","setDistanceFromMovementPlane"}) do
    methods[name]=function(self,...) write(name,self,...);sizeCache[self]=nil;return self end
end
function methods:getSize()
    local size=sizeCache[self]
    if size==nil then size=read("getSize",self);sizeCache[self]=size end
    return size
end


local function context(env, fn, ...)
    local previous = activeEnvironment
    activeEnvironment = env
    local result=rawPack(protectedCall(fn,...))
    activeEnvironment=previous
    if not result[1] then error(result[2],0) end
    return rawUnpack(result,2,result.n)
end
local function loadInto(filename,env)
    local src=host("source",filename)
    local chunk,err=compile(src,"@"..filename,"t",env)
    if not chunk then error(err,2) end
    local result=rawPack(context(env,chunk))
    -- Standard geometry helper, equivalent for its four-number overload.
    -- Dense map generation calls it millions of times. Keep its other
    -- overloads (including their argument validation) in the original Lua.
    if filename=="utils.lua" and host("standardUtils") then
        if legacyEntityTables then
            env._fourArgumentsIntoCoordinates=function(a,b,c,d)
                if rawType(a)=="table" and rawType(b)=="table" then local x,y=a:getPosition();local xx,yy=b:getPosition();return x,y,xx,yy end
                if rawType(a)=="table" and rawType(b)=="number" and rawType(c)=="number" then local x,y=a:getPosition();return x,y,b,c end
                if rawType(a)=="number" and rawType(b)=="number" and rawType(c)=="table" then local x,y=c:getPosition();return a,b,x,y end
                return a,b,c,d
            end
        end
        local originalDistance=env.distance
        env.distance=function(a,b,c,d)
            if d~=nil then
                local x,y=a-c,b-d
                return math.sqrt(x*x+y*y)
            end
            return originalDistance(a,b,c,d)
        end
    end
    return rawUnpack(result,1,result.n)
end
local function requireFor(env)
    local loading={}
    return function(name)
        name=host("sourceName",name)
        if loading[name] then error("circular Lua require: "..rawTostring(name),2) end
        loading[name]=true
        local result=rawPack(protectedCall(loadInto,name,env))
        loading[name]=nil
        if not result[1] then error(result[2],0) end
        return rawUnpack(result,2,result.n)
    end
end
root.require=requireFor(root)
function Script()
    scriptCounter=scriptCounter+1
    local state={ id=scriptCounter, valid=true, variables={} }
    scripts[state.id]=state
    local api={}
    function api:run(filename)
        local env=rawMeta({}, {__index=base})
        env._G=env; env.require=requireFor(env)
        state.env=env; scriptByEnv[env]=state
        for key,value in rawPairs(state.variables) do env[key]=value end
        local result=rawPack(protectedCall(function()
            loadInto(filename,env)
            if type(env.init)=="function" then context(env,env.init) end
        end))
        if not result[1] then self:destroy();error(result[2],0) end
        return self
    end
    function api:destroy() state.valid=false;scripts[state.id]=nil;if state.env then scriptByEnv[state.env]=nil end end
    function api:isValid() return state.valid end
    function api:setVariable(name,value) state.variables[name]=value; if state.env then state.env[name]=value end; return self end
    function api:getVariable(name) return state.env and state.env[name] or state.variables[name] end
    return api
end

${ecsCompat}
for name,method in rawPairs(methods) do
    if name:sub(1,7)=="command" and root[name]==nil then
        root[name]=function(entity,...) return method(entity,...) end
    end
end
function table.deepcopy(value,seen)
    if rawType(value)~="table" or entityId(value) then return value end
    seen=seen or {}
    if seen[value] then return seen[value] end
    local result={}
    seen[value]=result
    for k,v in pairs(value) do result[table.deepcopy(k,seen)]=table.deepcopy(v,seen) end
    return result
end
function createClass()
    local class={}
    class.__index=class
    return rawMeta(class,{__call=function(cls,...)
        local value=rawMeta({},cls)
        if value.__init__ then value:__init__(...) end
        return value
    end})
end

-- Prefer the original public Lua implementation for methods not requiring
-- our optimized simulation boundary. Existing native-backed methods remain
-- authoritative and original helpers run in a private environment.
local fallbackRegistry={}
local fallbackEnv=rawMeta({}, {__index=root})
fallbackEnv._G=fallbackEnv
fallbackEnv.getLuaEntityFunctionTable=function() return fallbackRegistry end
fallbackEnv.require=requireFor(fallbackEnv)
local fallbackFiles={
 "api/entity/spaceobject.lua","api/entity/shiptemplatebasedobject.lua","api/entity/spaceship.lua","api/entity/playerspaceship.lua",
 "api/entity/cpuship.lua","api/entity/spacestation.lua","api/entity/warpjammer.lua","api/entity/artifact.lua","api/entity/asteroid.lua",
 "api/entity/mine.lua","api/entity/nebula.lua","api/entity/blackhole.lua","api/entity/planet.lua","api/entity/multiuse.lua",
 "api/entity/scanprobe.lua","api/entity/supplydrop.lua","api/entity/zone.lua","api/entity/beameffect.lua","api/entity/explosioneffect.lua",
 "api/gm.lua"
}
for _,filename in rawIpairs(fallbackFiles) do
    if host("hasSource",filename) then loadInto(filename,fallbackEnv) end
end
for name,method in rawPairs(fallbackRegistry) do
    if methods[name]==nil then methods[name]=method end
end
for name,value in rawPairs(fallbackEnv) do
    if rawType(value)=="function" and root[name]==nil and name:sub(1,2)~="__" then root[name]=value end
end
-- A mission may cast an existing ship or station without replacing its
-- comms function. The VM keeps the callbacks. Only data crosses the bridge.
local hailActions, encodeHail = {}, toJSON
local function hailWrite(ship,method,value)
    local id=entityId(ship)
    assert(id,"Expected an EEAI ship or station")
    host("write","hailActor",id,method,encodeHail(value))
    return id
end
EEAI={}
local choices, choiceSerial = {}, 0
function EEAI.choose(spec,callback)
    assert(rawType(callback)=="function" and rawType(spec)=="table","EEAI.choose needs a specification and callback")
    choiceSerial=choiceSerial+1
    host("write","choiceRequest",choiceSerial,encodeHail(spec))
    choices[choiceSerial]=callback
    return choiceSerial
end
function EEAI.cancelChoice(token)
    if choices[token] then
        choices[token]=nil
        host("write","choiceCancel",token)
    end
end
function EEAI.giveShipAutonomy(ship,spec)
    local id=hailWrite(ship,"cast",spec or {})
    hailActions[id]={}
    return ship
end
function EEAI.stop(ship)
    local id=hailWrite(ship,"stop",true)
    hailActions[id]=nil
end
function EEAI.setContext(ship,facts) hailWrite(ship,"context",facts) end
function EEAI.setTestimony(ship,answers) hailWrite(ship,"testimony",answers) end
function EEAI.setScript(ship,brief) hailWrite(ship,"script",brief) end
function EEAI.setGMAccess(ship,enabled)
    assert(rawType(enabled)=="boolean","Expected true or false for GM access")
    hailWrite(ship,"access",enabled)
end
function EEAI.setGMBrief(brief) host("write","hailActor","","brief",encodeHail(brief)) end
function EEAI.allowGM(ship,spec,callback)
    assert(rawType(callback)=="function" and rawType(spec)=="table","GM action needs a table and a callback")
    local id=hailWrite(ship,"allow",spec)
    hailActions[id][spec.id]=callback
end
function EEAI.revokeGM(ship,key)
    local id=hailWrite(ship,"revoke",key)
    hailActions[id][key]=nil
end
for key,value in rawPairs(root) do base[key]=value end
base._G=nil
local function commsContext(sourceId,targetId,session,event)
    local previousSource,previousTarget=root.comms_source,root.comms_target
    local previousShip,previousKey=activeCommsShip,activeCommsKey
    activeCommsShip=sourceId
    activeCommsKey=sourceId..":"..tostring(session)
    root.comms_source,root.comms_target=handle(sourceId),handle(targetId)
    local result=event and rawPack(protectedCall(event,handle(sourceId),handle(targetId))) or {true}
    root.comms_source,root.comms_target=previousSource,previousTarget
    activeCommsShip,activeCommsKey=previousShip,previousKey
    if not result[1] then error(result[2],0) end
    return rawUnpack(result,2,result.n or #result)
end
local rootUpdateErrors=0
local function callCallback(id,event,...)
    local cb=callbacks[id] and callbacks[id][event]
    if cb then
        local ok,message=protectedCall(cb,handle(id),...)
        if not ok then host("write","callbackError",event,rawTostring(message)) end
    end
end
return function(event,...)
    positionCache, sizeCache = {},{}
    local args=rawPack(...)
    if event=="init" then
        legacyEntityTables=host("legacyEntityTables")
        loadInto(args[1],root)
        if type(root.init)=="function" then context(root,root.init) end
        if not getPlayerShip(-1) and host("read","autoPlayerEnabled") then PlayerSpaceship():setFaction("Human Navy"):setTemplate("Atlantis");host("write","autoPlayer") end
        -- The original engine delivers zero-delta updates while the GM
        -- prepares player ships before unpausing (e.g. Capture the Flag).
        if type(root.update)=="function" then context(root,root.update,0) end
        advanceThreads(0)
    elseif event=="spawnPlayer" then
        if allowNewPlayerShips() then
            local ship=PlayerSpaceship():setFaction(args[2]):setPosition(args[3],args[4]):setTemplate(args[1])
            if type(root.update)=="function" then context(root,root.update,0) end
        end
    elseif event=="transferCrew" then
        local current=handle(args[2] or host("read","controlledPlayer"))
        if current then
            if args[3] then current:transferPlayersAtPositionToShip(args[3],handle(args[1]))
            else current:transferPlayersToShip(handle(args[1])) end
        end
    elseif event=="tick" then
        local updateError
        if rootUpdateErrors<5 and type(root.update)=="function" then
            local ok,message=protectedCall(context,root,root.update,args[1])
            if ok then rootUpdateErrors=0 else
                rootUpdateErrors=rootUpdateErrors+1
                updateError=message
            end
        end
        advanceThreads(args[1])
        for id=1,scriptCounter do
            local s=scripts[id]
            if s and s.valid and s.env and type(s.env.update)=="function" then
                local ok,message=protectedCall(context,s.env,s.env.update,args[1])
                if not ok then host("write","callbackError","childUpdate",rawTostring(message)) end
            end
        end
        if updateError then error(updateError,0) end
    elseif event=="destroyed" then callCallback(args[1],"destroyed")
    elseif event=="destruction" or event=="damage" or event=="shieldDamage" then
        if args[2] then callCallback(args[1],event,handle(args[2])) else callCallback(args[1],event) end
    elseif event=="scan" then callCallback(args[1],"scan",handle(args[2] or "player"),handle(args[3] or args[2] or "player"))
    elseif event=="scanStarted" then callCallback(args[1],"scanStarted",handle(args[2] or "player"),handle(args[3] or args[2] or "player"))
    elseif event=="scanCancelled" then callCallback(args[1],"scanCancelled",handle(args[2] or "player"),handle(args[3] or args[2] or "player"))
    elseif event=="missileLaunch" then callCallback(args[1],"missileLaunch",handle(args[2]),args[3])
    elseif event=="probeLaunch" then callCallback(args[1],"probeLaunch",handle(args[2]))
    elseif event=="probeLink" then callCallback(args[1],"probeLink",handle(args[2]))
    elseif event=="probeUnlink" then callCallback(args[1],"probeUnlink",handle(args[2]))
    elseif event=="collision" then
        callCallback(args[1],"collision",handle(args[2]))
        callCallback(args[2],"collision",handle(args[1]))
        if read("isPlayerShip",handle(args[2])) then callCallback(args[1],"playerCollision",handle(args[2])); if read("isPickupAllowed",handle(args[1])) then callCallback(args[1],"pickup",handle(args[2])) end end
        if read("isPlayerShip",handle(args[1])) then callCallback(args[2],"playerCollision",handle(args[1])); if read("isPickupAllowed",handle(args[2])) then callCallback(args[2],"pickup",handle(args[1])) end end
    elseif event=="teleport" then callCallback(args[1],"teleport",handle(args[2]))
    elseif event=="arrival" then callCallback(args[1],"arrival",{args[2],args[3]})
    elseif event=="expiration" then callCallback(args[1],"expiration")
    elseif event=="gmCreate" then
        local kind,template,faction,x,y,heading=rawUnpack(args,1,6)
        local obj=make(kind)
        host("write","gmCreated",entityId(obj))
        obj:setPosition(x,y)
        if faction then obj:setFaction(faction) end
        if heading then obj:setHeading(heading) end
        if template then obj:setTemplate(template) end
        if kind=="SupplyDrop" then obj:setEnergy(500):setWeaponStorage("Nuke",1):setWeaponStorage("Homing",4):setWeaponStorage("Mine",2):setWeaponStorage("EMP",1) end
    elseif event=="gmOrder" then
        local ids,order,x,y,targetId=rawUnpack(args,1,5)
        local target=handle(targetId)
        local simple={idle="orderIdle",roaming="orderRoaming",standGround="orderStandGround"}
        local location={flyTowards="orderFlyTowards",flyTowardsBlind="orderFlyTowardsBlind",defendLocation="orderDefendLocation",roamingAt="orderRoamingAt"}
        local targeted={defendTarget="orderDefendTarget",attack="orderAttack",dock="orderDock",retreat="orderRetreat"}
        for _,id in rawIpairs(ids) do
            local obj=handle(id)
            if obj:isValid() then
                if simple[order] then methods[simple[order]](obj)
                elseif location[order] then methods[location[order]](obj,x,y)
                elseif targeted[order] then methods[targeted[order]](obj,target)
                elseif order=="formation" then obj:orderFlyFormation(target,x or 0,y or 0) end
            end
        end
    elseif event=="gmEdit" then
        local ids,callsign,heading,faction,hull,x,y,shieldStyle,explosionStyle=rawUnpack(args,1,9)
        for _,id in rawIpairs(ids) do
            local obj=handle(id)
            if obj:isValid() then
                if callsign then obj:setCallSign(callsign) end
                if heading then obj:setHeading(heading) end
                if faction then obj:setFaction(faction) end
                if hull and obj.components.hull then obj:setHull(hull) end
                if shieldStyle then obj:setShieldStyle(shieldStyle) end
                if explosionStyle then obj:setExplosionStyle(explosionStyle) end
                if x or y then local oldX,oldY=obj:getPosition();obj:setPosition(x or oldX,y or oldY) end
            end
        end
    elseif event=="gmRemove" then
        local ids,explode=args[1],args[2]
        for _,id in rawIpairs(ids) do
            local obj=handle(id)
            if obj:isValid() then
                if explode then
                    local x,y=obj:getPosition()
                    local blast=make("ExplosionEffect"):setSize(120):setPosition(x,y)
                    write("copyExplosionStyle",blast,entityId(obj))
                end
                obj:destroy()
            end
        end
    elseif event=="aiChoice" then
        local cb=choices[args[1]]
        choices[args[1]]=nil
        if cb then cb(args[2]) end
    elseif event=="hailAction" then
        local sourceId,targetId,session,key=args[1],args[2],args[3],args[4]
        local cb=hailActions[targetId] and hailActions[targetId][key]
        assert(cb,"Expired GM action")
        hailActions[targetId][key]=nil
        commsContext(sourceId,targetId,session,cb)
    elseif event=="gm" or event=="fleetSetup" then
        local cb=gmCallbacks[args[1]]
        if cb then cb() end
    elseif event=="gmClick" then if gmClick then gmClick(args[1],args[2]) end
    elseif event=="hail" then
        local id,sourceId,session=args[1],args[2],args[3]
        local cb=callbacks[id] and callbacks[id].comms
        if cb then
            if commsContext(sourceId,id,session,cb)==false then host("write","closeComms",sourceId) end
        else
            local file,explicit=read("getCommsScript",handle(id))
            if file and file~="" then
                if host("hasSource",file) then
                    -- Communications scripts get independent environments
                    -- and callback tables per ship/channel session.
                    commsContext(sourceId,id,session,function()
                        local env=rawMeta({}, {__index=root})
                        env._G=env; env.require=requireFor(env)
                        env.comms_source,env.comms_target=handle(sourceId),handle(id)
                        loadInto(file,env)
                        if type(rawGet(env,"comms"))=="function" then context(env,env.comms,handle(sourceId),handle(id)) end
                    end)
                elseif explicit then error("Missing communications script: "..file) end
            elseif explicit then host("write","closeComms",sourceId) end
        end
    elseif event=="reply" then
        local targetId,replyId,sourceId,session=args[1],args[2],args[3],args[4]
        local set=replies[sourceId..":"..tostring(session)]
        local cb=set and set[replyId]
        if cb then commsContext(sourceId,targetId,session,cb) end
    elseif event=="closeComms" then
        replies[args[1]..":"..tostring(args[2])]=nil
    elseif event=="custom" then
        local shipId=args[2] or host("read","controlledPlayer")
        local controls=customCallbacks[shipId]
        local control=controls and controls[args[1]]
        if control and control.kind~="addCustomInfo" then
            if control.kind=="addCustomMessage" then handle(shipId):removeCustom(args[1]) end
            if control.callback then control.callback() end
        end
    end
end
`;
