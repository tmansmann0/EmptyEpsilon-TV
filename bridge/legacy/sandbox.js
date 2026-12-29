import { LuaFactory, LuaGlobal, LuaType, LuaReturn, LuaEventMasks, LUA_REGISTRYINDEX } from 'wasmoon';

// Node resolves the asset from the installed module. The browser build places
// the exact same pinned interpreter beside its local simulation worker.
const isNode = typeof process !== 'undefined' && !!process.versions?.node;
const wasmUri = isNode ? undefined : new URL('./glue.wasm', import.meta.url).href;
const lua = await new LuaFactory(wasmUri).getLuaModule();
const MAX_STRING = 1024 * 1024;
const MAX_HEAP = 96 * 1024 * 1024;
const HOOK_COUNT = 1000;
const INITIAL_BUDGET = { instructions: 300000000, milliseconds: 12000, calls: 1000000 };
const EVENT_BUDGET = { instructions: 8000000, milliseconds: 250, calls: 60000 };
const GM_BUDGET = { instructions: 100000000, milliseconds: 5000, calls: 500000 };
const GM_EVENTS = new Set(['gm','gmClick','gmCreate','gmEdit','gmOrder','gmRemove','spawnPlayer']);
const encoder = new TextEncoder();
const textDecoder = new TextDecoder();

function cleanup(resource) {
  const {global,hostPointer,hookPointer}=resource;
  if(global.isClosed()) return;
  global.close();
  lua.module.removeFunction(hostPointer);
  lua.module.removeFunction(hookPointer);
}
const finalizer = new FinalizationRegistry(cleanup);

// Only this primitive C API is registered in Lua. Wasmoon's high-level JS
// proxy/object interop is deliberately unused, including in exception paths.
function readValue(L,index) {
  switch(lua.module._lua_type(L,index)) {
    case LuaType.Nil:return null;
    case LuaType.Boolean:return !!lua.module._lua_toboolean(L,index);
    case LuaType.Number: {
      const value=lua.module._lua_tonumberx(L,index,0);
      if(!Number.isFinite(value))throw Error('Lua API numbers must be finite.');
      return value;
    }
    case LuaType.String: {
      const length=Number(lua.module._lua_rawlen(L,index));
      if(length>MAX_STRING)throw Error('Lua string exceeds the 1 MB limit.');
      // Reading a Lua string through the raw C pointer preserves embedded
      // NULs. C wrapper string conversion would otherwise truncate them.
      const pointer=lua.module._lua_tolstring(L,index,0);
      const data=lua.module.HEAPU8.subarray(pointer,pointer+length);
      return textDecoder.decode(data);
    }
    default:throw Error('Unsupported value passed to the Lua bridge API.');
  }
}
function pushString(L,value) {
  const encoded=encoder.encode(value);
  if(encoded.length>MAX_STRING)throw Error('Lua string exceeds the 1 MB limit.');
  const pointer=lua.module._malloc(encoded.length+1);
  if(!pointer)throw Error('Lua string allocation failed.');
  try {
    lua.module.HEAPU8.set(encoded,pointer);
    lua.module._lua_pushlstring(L,pointer,encoded.length);
  } finally {lua.module._free(pointer);}
}
function pushValue(L,value) {
  if(value===undefined||value===null)lua.module._lua_pushnil(L);
  else if(typeof value==='number') {
    if(Number.isSafeInteger(value))lua.module._lua_pushinteger(L,BigInt(value));
    else lua.module._lua_pushnumber(L,value);
  } else if(typeof value==='boolean')lua.module._lua_pushboolean(L,Number(value));
  else if(typeof value==='string')pushString(L,value);
  else if(Array.isArray(value)) {
    lua.module._lua_createtable(L,value.length,0);
    for(let i=0;i<value.length;i++) {
      pushValue(L,value[i]);
      lua.module._lua_rawseti(L,-2,BigInt(i+1));
    }
  } else throw Error('Invalid return value from Lua bridge API.');
}
function setGlobalLibrary(L,name,opener) {
  opener(L);
  lua.lua_setglobal(L,name);
}

export class LegacySandbox {
  constructor(dispatch,bootstrap,startupCalls=INITIAL_BUDGET.calls) {
    // The allocator checks every Lua heap growth against a real byte limit.
    // LuaGlobal alone provides allocation tracing and no JS type extensions.
    this.global=new LuaGlobal(lua,true);
    this.global.setMemoryMax(MAX_HEAP);
    this.L=this.global.address;
    this.dispatch=dispatch;
    this.fatal=null;
    this.firstTick=true;
    this.startupBudget={...INITIAL_BUDGET,calls:startupCalls};
    const L=this.L;
    setGlobalLibrary(L,'_G',lua.luaopen_base);
    setGlobalLibrary(L,'table',lua.luaopen_table);
    setGlobalLibrary(L,'string',lua.luaopen_string);
    setGlobalLibrary(L,'math',lua.luaopen_math);
    setGlobalLibrary(L,'utf8',lua.luaopen_utf8);
    setGlobalLibrary(L,'coroutine',lua.luaopen_coroutine);

    const reference=new WeakRef(this);
    this.hostPointer=lua.module.addFunction(state=>{
      const sandbox=reference.deref();
      if(!sandbox)return 0;
      let outputs;
      try {
        if(sandbox.fatal)throw Error(sandbox.fatal);
        if(++sandbox.calls>sandbox.callLimit)sandbox.abort('Lua bridge call limit exceeded.');
        if((sandbox.calls&63)===0&&performance.now()>sandbox.deadline)sandbox.abort('Lua execution time limit exceeded.');
        const input=[],top=lua.module._lua_gettop(state);
        for(let i=1;i<=top;i++)input.push(readValue(state,i));
        outputs=sandbox.dispatch(...input)??[];
      } catch(error) {
        // Return a conventional Lua error, not a JS Error userdata.
        lua.luaL_where(state,1);
        lua.lua_pushstring(state,String(error?.message??error).slice(0,2000));
        lua.lua_concat(state,2);
        return lua.lua_error(state);
      }
      // Let Lua's protected-call boundary handle allocation errors from the C
      // API. Catching Emscripten's native unwind signal inside JS is unsafe.
      for(const value of outputs)pushValue(state,value);
      return outputs.length;
    },'ii');
    this.hookPointer=lua.module.addFunction(state=>{
      const sandbox=reference.deref();
      if(!sandbox)return;
      sandbox.instructions+=HOOK_COUNT;
      if(sandbox.fatal||sandbox.instructions>sandbox.instructionLimit||performance.now()>sandbox.deadline) {
        sandbox.fatal ??= sandbox.instructions>sandbox.instructionLimit?'Lua instruction limit exceeded.':'Lua execution time limit exceeded.';
        // If a script catches the quota exception with pcall, abort again
        // before it can execute another Lua instruction.
        lua.lua_sethook(state,sandbox.hookPointer,LuaEventMasks.Count,1);
        lua.lua_pushstring(state,sandbox.fatal);
        lua.lua_error(state);
      }
    },'vii');
    this.resource={global:this.global,hostPointer:this.hostPointer,hookPointer:this.hookPointer};
    finalizer.register(this,this.resource,this);
    lua.lua_pushcclosure(L,this.hostPointer,0);
    lua.lua_setglobal(L,'__ee_host');
    try {
      this.withBudget(INITIAL_BUDGET,()=>{
        const source=encoder.encode(bootstrap);
        this.check(lua.luaL_loadbufferx(L,bootstrap,source.length,'@bridge-runtime','t'));
        this.check(lua.lua_pcallk(L,0,1,0,0,null));
        this.entry=lua.luaL_ref(L,LUA_REGISTRYINDEX);
      });
    } catch(error) {this.close();throw error;}
  }

  abort(message) {
    this.fatal??=message;
    lua.lua_sethook(this.L,this.hookPointer,LuaEventMasks.Count,1);
    throw Error(this.fatal);
  }
  withBudget(budget,run) {
    const L=this.L;
    this.deadline=performance.now()+budget.milliseconds;
    this.instructions=0;
    this.calls=0;
    this.callLimit=budget.calls;
    this.instructionLimit=budget.instructions;
    lua.lua_sethook(L,this.hookPointer,LuaEventMasks.Count,HOOK_COUNT);
    try {
      const result=run();
      if(this.fatal)throw Error(this.fatal);
      return result;
    } finally {lua.lua_sethook(L,null,0,0);}
  }
  check(status) {
    if(status===LuaReturn.Ok)return;
    const message=this.fatal??(status===LuaReturn.ErrorMem?'Lua memory limit exceeded.':lua.lua_tolstring(this.L,-1,null)??'Lua scenario raised an error.');
    lua.lua_settop(this.L,0);
    const error=Error(message);error.legacyFatal=!!this.fatal||status===LuaReturn.ErrorMem;throw error;
  }
  invoke(event,args=[]) {
    if(this.fatal)throw Error(this.fatal);
    const L=this.L;
    const firstPositiveTick=event==='tick'&&this.firstTick&&args[0]>0;
    const initial=event==='init'||event==='fleetSetup'||firstPositiveTick;
    if(firstPositiveTick)this.firstTick=false;
    const budget=initial?this.startupBudget:GM_EVENTS.has(event)?GM_BUDGET:EVENT_BUDGET;
    return this.withBudget(budget,()=>{
      lua.lua_rawgeti(L,LUA_REGISTRYINDEX,BigInt(this.entry));
      pushValue(L,event);
      for(const value of args)pushValue(L,value);
      this.check(lua.lua_pcallk(L,args.length+1,0,0,0,null));
    });
  }
  close() {
    finalizer.unregister(this);
    cleanup(this.resource);
  }
}
