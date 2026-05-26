<script lang="ts">
	import { T } from '@threlte/core';
	import * as THREE from 'three';
	import { CHASSIS_DARK } from '$lib/utils/constants';

	// Pre-create materials to avoid recreation
	const chassisMaterial = new THREE.MeshPhysicalMaterial({
		color: new THREE.Color(CHASSIS_DARK),
		metalness: 0.8,
		roughness: 0.4,
		clearcoat: 0.2,
		clearcoatRoughness: 0.3
	});

	// The glass faceplate material
	const glassMaterial = new THREE.MeshPhysicalMaterial({
		color: 0xffffff,
		transmission: 0.98, // highly transparent
		opacity: 1,
		transparent: true,
		roughness: 0.05,
		ior: 1.5,
		thickness: 0.1,
		clearcoat: 1.0,
		clearcoatRoughness: 0.1,
		metalness: 0.0,
		side: THREE.DoubleSide
	});
</script>

<T.Group>
	<!-- Dark room enclosure (inverted normals so we are inside) -->
	<T.Mesh position={[0, 0, 0]}>
		<T.BoxGeometry args={[10, 10, 10]} />
		<T.MeshBasicMaterial color={CHASSIS_DARK} side={THREE.BackSide} />
	</T.Mesh>

	<!-- The oscilloscope chassis frame -->
	<T.Mesh position={[0, -0.1, 0]} material={chassisMaterial}>
		<T.BoxGeometry args={[3.2, 0.2, 3.2]} />
	</T.Mesh>

	<!-- Back wall behind the grid -->
	<T.Mesh position={[0, 1.0, -1.5]} material={chassisMaterial}>
		<T.BoxGeometry args={[3.2, 2.0, 0.2]} />
	</T.Mesh>

	<!-- Side walls -->
	<T.Mesh position={[-1.5, 1.0, 0]} material={chassisMaterial}>
		<T.BoxGeometry args={[0.2, 2.0, 3.2]} />
	</T.Mesh>
	<T.Mesh position={[1.5, 1.0, 0]} material={chassisMaterial}>
		<T.BoxGeometry args={[0.2, 2.0, 3.2]} />
	</T.Mesh>
</T.Group>
