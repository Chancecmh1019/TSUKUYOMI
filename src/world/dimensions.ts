// Physical design figures in metres. Original design, not film/VR survey data.
export const size={
 eye:1.65, walking:1.58, stride:.67, navigationPadding:.14,
 bridge:{railX:2.23,railThickness:.158,deckWidth:4.46,front:31.15,rear:9.82,railHeight:1.06,lanternHeight:2.13,lanternRadius:.18,plank:.187},
 gate:{xScale:.70,yScale:.98,zScale:.86},
 innerGate:{xScale:.80,yScale:.83,zScale:.9},
} as const;
export const bridgeClearWidth=2*size.bridge.railX-size.bridge.railThickness;
export const bridgeWalkHalf=size.bridge.railX-size.navigationPadding;
