import * as THREE from 'three'; // three จากที่กำหนดใน importmap
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import Stats from 'three/addons/libs/stats.module.js';
import { M3D, createLabel2D, FPS } from './utils-module.js';

document.addEventListener("DOMContentLoaded", main);

function main() {
	// ใช้ M3D ที่นำเข้ามา
	document.body.appendChild(M3D.renderer.domElement);
	document.body.appendChild(M3D.cssRenderer.domElement);

	M3D.renderer.setClearColor(0x333333); // กำหนดสีพื้นหลังของ renderer (canvas)
	M3D.renderer.setPixelRatio(window.devicePixelRatio); // ปรับความละเอียดของ renderer ให้เหมาะสมกับหน้าจอ
	M3D.renderer.shadowMap.enabled = true; // เปิดใช้งาน shadow map
	M3D.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // กำหนดประเภทของ shadow map
	M3D.renderer.physicallyCorrectLights = true; // เปิดใช้งานการคำนวณแสงแบบฟิสิกส์
	M3D.renderer.outputEncoding = THREE.sRGBEncoding; // กำหนดการเข้ารหัสสีของ renderer
	M3D.renderer.setAnimationLoop(animate); // ตั้งค่า animation loop
	// สร้าง GUI ก่อนใช้งาน (จะใช้สำหรับปรับแสง/พารามิเตอร์อื่นๆ)
	const gui = new GUI(); // สร้าง GUI สำหรับปรับแต่งค่าต่างๆ

	// จัดมุมกล้องให้อยู่ในจุดที่ต้องการ
	M3D.camera.position.set(10, 10, 10); // กำหนดตำแหน่งกล้อง
	M3D.camera.lookAt(0, 0, 0); // ให้กล้องมองไปที่จุดศูนย์กลางของฉาก
	// ควบคุมกล้องด้วยเมาส์ (ฟังเหตุการณ์จาก canvas ของ renderer)
	M3D.controls = new OrbitControls(M3D.camera, M3D.renderer.domElement);
	M3D.controls.enableDamping = true; // เปิดการหน่วงเวลาในการควบคุม
	M3D.controls.dampingFactor = 0.05;	// กำหนดค่าการหน่วงเวลา
	M3D.controls.enableZoom = true; // เปิดการซูมกล้อง
	M3D.controls.enablePan = true; // เปิดการเลื่อนกล้อง
	M3D.controls.maxPolarAngle = Math.PI / 2; // จำกัดมุมการหมุนในแนวตั้งไม่ให้ต่ำกว่าแนวนอน

	// Prepaire objects here
	// TODO: วาดฉากทิวทัศน์ 3D ด้วย Three.js
	// Plane
	const geometryPlane = new THREE.PlaneGeometry(20, 20); // สร้างพื้นผิว Plane ขนาด 20x20
	const materialPlane = new THREE.MeshStandardMaterial({ color: 0x808080, side: THREE.DoubleSide }); // สร้างวัสดุพื้นฐานสีเทา
	const meshPlane = new THREE.Mesh(geometryPlane, materialPlane); // สร้าง Mesh จาก Geometry และ Material
	meshPlane.position.set(0, 0, 0); // กำหนดตำแหน่งของ Mesh
	meshPlane.rotation.x = -Math.PI / 2; // หมุน Plane ให้หงายขึ้น
	meshPlane.receiveShadow = true; // ให้พื้นรับเงา
	M3D.scene.add(meshPlane); // เพิ่ม Mesh ลงใน Scene

	// สร้าง Ambient Light เพื่อให้แสงพื้นฐานทั่วฉาก
	const ambientLight = new THREE.AmbientLight(0xf0f0f0, 1); // สีเทาอ่อน
	M3D.scene.add(ambientLight);

	// สร้าง Directional Light เพื่อจำลองแสงอาทิตย์
	const dirLightSimple = new THREE.DirectionalLight(0xffffff, 1); // สีขาว intensity=1
	dirLightSimple.position.set(-10, 5, 0);
	// ให้ไฟชี้ไปที่จุดศูนย์กลางของฉาก
	dirLightSimple.target.position.set(5, 0, 0);
	M3D.scene.add(dirLightSimple.target);
	dirLightSimple.castShadow = true;
	// ขยายขอบเขตกล้องเงาให้ครอบคลุม plane ขนาด 20x20
	const halfPlane = 10; // เล็กน้อยมากกว่า 10 เพื่อเผื่อขอบ
	dirLightSimple.shadow.mapSize.width = 1064; // เพิ่มความละเอียดเงา
	dirLightSimple.shadow.mapSize.height = 1064;
	dirLightSimple.shadow.camera.left = -halfPlane;
	dirLightSimple.shadow.camera.right = halfPlane;
	dirLightSimple.shadow.camera.near = 0.5;
	dirLightSimple.shadow.camera.far = 100;
	M3D.scene.add(dirLightSimple);


	// โหลดโมเดล bob1.glb และเพิ่มเข้าไปในฉาก(ฉากหลัง)
	const gltfLoader = new GLTFLoader();
	gltfLoader.load('./bob1.glb', function(gltf) {
		const model = gltf.scene || gltf.scenes[0];
		if (!model) return; // เข้าถึงโมเดลที่โหลดมา
		model.scale.set(0.5, 0.5, 0.5); // ปรับขนาดโมเดล
		model.position.set(0, 0.5, 0); // กำหนดตำแหน่งของโมเดลในฉาก
		model.traverse((n) => {
			if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
		});
		M3D.scene.add(model);
		console.log('bob1.glb loaded');
	}, function (xhr) { //Function ทำงานเมื่อการโหลดโมเดล 3D กำลังดำเนินการ
		if (xhr && xhr.total) console.log((xhr.loaded / xhr.total * 100).toFixed(2) + '% loaded');
	}, function (err) { // Function ทำงานเมื่อโหลดโมเดล 3D ไม่สำเร็จ
		console.error('Error loading bob1.glb', err);
	});

	// โหลดโมเดล house.glb และเพิ่มเข้าไปในฉาก(บ้าน)
	const house = new GLTFLoader();
	gltfLoader.load('./house.glb', function(gltf) {
		const model = gltf.scene || gltf.scenes[0];
		if (!model) return; // เข้าถึงโมเดลที่โหลดมา
		model.scale.set(0.5, 0.5, 0.5); // ปรับขนาดโมเดล
		model.position.set(0, 1.2, -5); // กำหนดตำแหน่งของโมเดลในฉาก
		model.traverse((n) => {
			if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
		});
		M3D.scene.add(model);
		console.log('house.glb loaded');
	}, function (xhr) { //Function ทำงานเมื่อการโหลดโมเดล 3D กำลังดำเนินการ
		if (xhr && xhr.total) console.log((xhr.loaded / xhr.total * 100).toFixed(2) + '% loaded');
	}, function (err) { // Function ทำงานเมื่อโหลดโมเดล 3D ไม่สำเร็จ
		console.error('Error loading house.glb', err);
	});

	// โหลดโมเดล fram.glb และเพิ่มเข้าไปในฉาก(ทุ่งนา)
	const fram = new GLTFLoader();
	gltfLoader.load('./fram.glb', function(gltf) {
		const model = gltf.scene || gltf.scenes[0];
		if (!model) return;
		model.scale.set(0.03, 0.03, 0.03); // ปรับขนาดโมเดล
		model.position.set(5, 1.2, 5); // กำหนดตำแหน่งของโมเดลในฉาก
		model.traverse((n) => {
			if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
		}); 
		M3D.scene.add(model);
		console.log('fram.glb loaded');
	}, function (xhr) { //Function ทำงานเมื่อการโหลดโมเดล 3D กำลังดำเนินการ
		if (xhr && xhr.total) console.log((xhr.loaded / xhr.total * 100).toFixed(2) + '% loaded');
	}, function (err) { // Function ทำงานเมื่อโหลดโมเดล 3D ไม่สำเร็จ
		console.error('Error loading fram.glb', err);
	});

	// Stats
	const stats = new Stats(); // สร้าง Stats เพื่อตรวจสอบประสิทธิภาพ
	document.body.appendChild(stats.dom); // เพิ่ม Stats ลงใน body ของ HTML
	function animate() {
		M3D.controls.update(); // อัปเดต controls
		stats.update(); // อัปเดต Stats
		FPS.update(); // อัปเดต FPS

		// UPDATE state of objects here
		// TODO: อัปเดตสถานะของวัตถุต่างๆ ที่ต้องการในแต่ละเฟรม (เช่น การเคลื่อนที่, การหมุน ฯลฯ)


		// RENDER scene and camera
		M3D.renderer.render(M3D.scene, M3D.camera); // เรนเดอร์ฉาก
		M3D.cssRenderer.render(M3D.scene, M3D.camera); // เรนเดอร์ CSS2DRenderer
		console.log(`FPS: ${FPS.fps}`); // แสดงค่า FPS ในคอนโซล
	}
}