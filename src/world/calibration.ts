// Original laboratory fixtures, not camera matches measured from the reference.
const studyCameras = {
  gardenArrival:{x:-7,y:1.65,z:18,yaw:-.37,pitch:.105,fov:58},
  gardenGallery:{x:5,y:1.65,z:-5,yaw:-.32,pitch:.068,fov:60},
  gardenCorner:{x:-7,y:1.65,z:-5,yaw:-1.57,pitch:.046,fov:58},
  teaRoomAlcove:{x:.16,y:1.43,z:2.64,yaw:Math.PI-.074,pitch:-.018,fov:53},
  depthStone:{x:.18,y:-5.93,z:4.25,yaw:.20,pitch:-.28,fov:57},
  duskPier:{x:3,y:2.97,z:25.05,yaw:.22,pitch:-.075,fov:51},
  moonHarbour:{x:1.29,y:2.26,z:29.80,yaw:-1.08,pitch:-.115,fov:56},
  teaRoomFront:{x:0,y:.74,z:2.30,yaw:0,pitch:-.037,fov:39},
  depthVista:{x:-.35,y:-5.85,z:6.2,yaw:.066,pitch:.76,fov:65},
  duskVista:{x:0,y:2.91,z:20,yaw:0,pitch:.027,fov:42},
  duskLantern:{x:0,y:.39,z:10,yaw:-.163,pitch:-.018,fov:30},
  moonFestival:{y:5.1,x:0,z:34.25,yaw:0,pitch:.15,fov:46},
  moonDetails:{y:4.15,x:9.65,z:1.45,yaw:1.08,pitch:.035,fov:53},
  moonFish:{y:2.28,x:-2.55,z:20.75,yaw:-.16,pitch:.26,fov:61},
  approach:{y:1.65,x:0,z:26,yaw:0,pitch:.01,fov:52},
  gateway:{y:1.65,x:-1.68,z:21,yaw:-.22,pitch:.10,fov:53},
  court:{y:1.65,x:3.4,z:-11,yaw:.22,pitch:.045,fov:49},
  water:{y:4.4,x:-1.685,z:23,yaw:.79,pitch:-.20,fov:56},
  landing:{y:1.65,x:0,z:36.8,yaw:0,pitch:.019,fov:54},
  west:{y:1.65,x:-16.4,z:-12.35,yaw:Math.PI*.5,pitch:-.02,fov:54},
  southJoint:{y:1.65,x:0,z:31.35,yaw:0,pitch:.017,fov:53},
  northJoint:{y:1.65,x:0,z:10.43,yaw:0,pitch:.018,fov:53},
  westJoint:{y:1.65,x:-17.43,z:-12.35,yaw:Math.PI*.5,pitch:-.06,fov:55},
  teaJoint:{y:1.65,x:-21.53,z:-9.80,yaw:Math.PI,pitch:-.05,fov:55},
  cityVista:{y:3.05,x:17.24,z:-12.35,yaw:-.9,pitch:.045,fov:53},
  cinema:{y:1.65,x:0,z:28.45,yaw:0,pitch:.055,fov:46},
} as const;
export type CameraName=keyof typeof studyCameras;
export function calibrationView(name:string|null){
  return name && Object.hasOwn(studyCameras,name)?studyCameras[name as CameraName]:null;
}
