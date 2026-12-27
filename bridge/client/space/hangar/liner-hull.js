// Soft contacts projected onto existing floors, walls and the apron.
// The visible hull, complete gangways and freight terminal live in the GLB.
export function lighting(pools) {
  for(const s of [-1,1]) {
    for(const x of [28*s,57*s])for(const z of [8.4,-34])
      pools.add(x,.063,z,25.26,19.33,0x020611,.955)
    for(const x of [22.347,44.271])
      pools.add(s*x,7.895,16.934,6.11,4.64,0xffbf61,.22,true)
    for(const x of [-63.3,12.71])
      pools.add(x,.042,46.75+s*5.023,12,8.13,0x020610,.87)
    pools.add(7.003*s,16.964,-20.131,14.524,5.575,0xff9f4e,.41,true)
    for(let i=0;i<4;i++) {
      const z=13.658-i*9.767
      pools.add(12.634*s,19.862,z+1.249,6,9,0xffaf59,.43,true)
      pools.add(5.633*s,24.711,z+.583,14.478,4.724,0xffcc86,.327,true)
      pools.add(5.613*s,3.683,z,16.785,15.721,0xf79643,.35)
    }
  }
  for(let j=0;j<3;j++)pools.add(-16.9-13.82*j,.039,52.01,19.31,6.5,0x070812,.83)
  for(let j=-3;j<=3;j++)pools.add(19.27*j,.023,-13.82,60,76,0x020611,.67)
}
