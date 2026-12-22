// Render 3D real (WebGL 2 con three.js) para los componentes del twincharger. Todo se construye por código.
import * as THREE from '../node_modules/three/build/three.module.js';
import { RoomEnvironment } from '../node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from '../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
