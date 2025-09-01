/**
 * Three.js helper functions for 3D model generation and manipulation
 * This file provides utilities for creating and managing 3D geometry
 */

export interface Roof3DModel {
  vertices: number[];
  faces: number[];
  normals: number[];
  uvs: number[];
}

export interface ObstacleGeometry {
  position: { x: number; y: number; z: number };
  dimensions: { width?: number; height?: number; depth?: number; radius?: number };
  type: "rectangle" | "circle" | "polygon";
}

/**
 * Generate 3D model data for a rectangular roof
 * @param length Roof length in meters
 * @param width Roof width in meters
 * @param height Building height in meters
 * @param parapetHeight Height of parapet walls
 * @param parapetThickness Thickness of parapet walls
 * @returns 3D model data
 */
export function generateRectangularRoof(
  length: number,
  width: number,
  height: number,
  parapetHeight: number,
  parapetThickness: number
): Roof3DModel {
  const vertices: number[] = [];
  const faces: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const halfLength = length / 2;
  const halfWidth = width / 2;

  // Roof surface vertices
  vertices.push(
    // Roof corners
    -halfLength, height, -halfWidth,  // 0: back-left
    halfLength, height, -halfWidth,   // 1: back-right
    halfLength, height, halfWidth,    // 2: front-right
    -halfLength, height, halfWidth,   // 3: front-left
  );

  // Parapet wall vertices
  const parapetTop = height + parapetHeight;
  
  // Outer parapet corners
  vertices.push(
    -halfLength - parapetThickness, parapetTop, -halfWidth - parapetThickness, // 4
    halfLength + parapetThickness, parapetTop, -halfWidth - parapetThickness,  // 5
    halfLength + parapetThickness, parapetTop, halfWidth + parapetThickness,   // 6
    -halfLength - parapetThickness, parapetTop, halfWidth + parapetThickness,  // 7
  );

  // Inner parapet corners (top of walls)
  vertices.push(
    -halfLength, parapetTop, -halfWidth, // 8
    halfLength, parapetTop, -halfWidth,  // 9
    halfLength, parapetTop, halfWidth,   // 10
    -halfLength, parapetTop, halfWidth,  // 11
  );

  // Roof surface faces (2 triangles)
  faces.push(
    0, 1, 2,  // Triangle 1
    0, 2, 3   // Triangle 2
  );

  // Parapet wall faces
  // Front wall
  faces.push(3, 2, 10, 3, 10, 11);
  // Right wall  
  faces.push(2, 1, 9, 2, 9, 10);
  // Back wall
  faces.push(1, 0, 8, 1, 8, 9);
  // Left wall
  faces.push(0, 3, 11, 0, 11, 8);

  // Generate normals (simplified)
  for (let i = 0; i < vertices.length / 3; i++) {
    normals.push(0, 1, 0); // All pointing up for simplicity
  }

  // Generate UVs
  for (let i = 0; i < vertices.length / 3; i++) {
    uvs.push(0, 0); // Basic UV mapping
  }

  return { vertices, faces, normals, uvs };
}

/**
 * Generate 3D model data for a polygonal roof
 * @param coordinates Array of 2D coordinates
 * @param height Building height in meters
 * @param parapetHeight Height of parapet walls
 * @param parapetThickness Thickness of parapet walls
 * @returns 3D model data
 */
export function generatePolygonalRoof(
  coordinates: Array<{ x: number; y: number }>,
  height: number,
  parapetHeight: number,
  parapetThickness: number
): Roof3DModel {
  const vertices: number[] = [];
  const faces: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  if (coordinates.length < 3) {
    return { vertices, faces, normals, uvs };
  }

  // Add roof surface vertices
  coordinates.forEach(coord => {
    vertices.push(coord.x, height, coord.y);
  });

  // Triangulate polygon (simple fan triangulation)
  for (let i = 1; i < coordinates.length - 1; i++) {
    faces.push(0, i, i + 1);
  }

  // Add parapet wall vertices and faces
  const parapetTop = height + parapetHeight;
  const vertexOffset = coordinates.length;

  coordinates.forEach(coord => {
    // Add top vertices for parapet
    vertices.push(coord.x, parapetTop, coord.y);
  });

  // Generate parapet wall faces
  for (let i = 0; i < coordinates.length; i++) {
    const next = (i + 1) % coordinates.length;
    const bottom1 = i;
    const bottom2 = next;
    const top1 = i + vertexOffset;
    const top2 = next + vertexOffset;

    // Two triangles per wall segment
    faces.push(bottom1, bottom2, top2);
    faces.push(bottom1, top2, top1);
  }

  // Generate normals
  for (let i = 0; i < vertices.length / 3; i++) {
    normals.push(0, 1, 0);
  }

  // Generate UVs
  for (let i = 0; i < vertices.length / 3; i++) {
    uvs.push(0, 0);
  }

  return { vertices, faces, normals, uvs };
}

/**
 * Generate obstacle geometry
 * @param obstacle Obstacle parameters
 * @returns Obstacle geometry data
 */
export function generateObstacleGeometry(obstacle: ObstacleGeometry): Roof3DModel {
  const vertices: number[] = [];
  const faces: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const { position, dimensions, type } = obstacle;

  if (type === "rectangle") {
    const width = dimensions.width || 1;
    const depth = dimensions.depth || dimensions.height || 1;
    const height = 0.5; // Default obstacle height

    const halfWidth = width / 2;
    const halfDepth = depth / 2;

    // Rectangle vertices
    vertices.push(
      position.x - halfWidth, position.z + height, position.y - halfDepth,
      position.x + halfWidth, position.z + height, position.y - halfDepth,
      position.x + halfWidth, position.z + height, position.y + halfDepth,
      position.x - halfWidth, position.z + height, position.y + halfDepth,
    );

    // Rectangle faces
    faces.push(0, 1, 2, 0, 2, 3);

  } else if (type === "circle") {
    const radius = dimensions.radius || 0.5;
    const segments = 16;
    const height = 0.5;

    // Center vertex
    vertices.push(position.x, position.z + height, position.y);

    // Circle vertices
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const x = position.x + Math.cos(angle) * radius;
      const z = position.y + Math.sin(angle) * radius;
      vertices.push(x, position.z + height, z);
    }

    // Circle faces (fan triangulation)
    for (let i = 1; i < segments; i++) {
      faces.push(0, i, i + 1);
    }
  }

  // Generate normals and UVs
  for (let i = 0; i < vertices.length / 3; i++) {
    normals.push(0, 1, 0);
    uvs.push(0, 0);
  }

  return { vertices, faces, normals, uvs };
}

/**
 * Export model data as GLTF format (simplified)
 * @param model 3D model data
 * @param obstacles Array of obstacles
 * @returns GLTF JSON string
 */
export function exportToGLTF(model: Roof3DModel, obstacles: ObstacleGeometry[] = []): string {
  const gltf = {
    asset: {
      version: "2.0",
      generator: "Roof 3D Designer"
    },
    scene: 0,
    scenes: [
      {
        nodes: [0, ...obstacles.map((_, i) => i + 1)]
      }
    ],
    nodes: [
      {
        name: "Roof",
        mesh: 0
      },
      ...obstacles.map((_, i) => ({
        name: `Obstacle_${i}`,
        mesh: i + 1
      }))
    ],
    meshes: [
      {
        name: "Roof",
        primitives: [
          {
            attributes: {
              POSITION: 0,
              NORMAL: 1
            },
            indices: 2
          }
        ]
      },
      ...obstacles.map((_, i) => ({
        name: `Obstacle_${i}`,
        primitives: [
          {
            attributes: {
              POSITION: (i + 1) * 3,
              NORMAL: (i + 1) * 3 + 1
            },
            indices: (i + 1) * 3 + 2
          }
        ]
      }))
    ],
    accessors: [
      // Main roof accessors
      {
        bufferView: 0,
        componentType: 5126,
        count: model.vertices.length / 3,
        type: "VEC3"
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: model.normals.length / 3,
        type: "VEC3"
      },
      {
        bufferView: 2,
        componentType: 5123,
        count: model.faces.length,
        type: "SCALAR"
      }
    ],
    bufferViews: [
      {
        buffer: 0,
        byteOffset: 0,
        byteLength: model.vertices.length * 4
      },
      {
        buffer: 0,
        byteOffset: model.vertices.length * 4,
        byteLength: model.normals.length * 4
      },
      {
        buffer: 0,
        byteOffset: (model.vertices.length + model.normals.length) * 4,
        byteLength: model.faces.length * 2
      }
    ],
    buffers: [
      {
        byteLength: (model.vertices.length + model.normals.length) * 4 + model.faces.length * 2
      }
    ]
  };

  return JSON.stringify(gltf, null, 2);
}

/**
 * Export model data as OBJ format
 * @param model 3D model data
 * @param obstacles Array of obstacles
 * @returns OBJ file content
 */
export function exportToOBJ(model: Roof3DModel, obstacles: ObstacleGeometry[] = []): string {
  let obj = "# Roof 3D Designer Export\n";
  obj += "# Generated by Roof 3D Designer\n\n";

  // Export roof vertices
  obj += "# Roof vertices\n";
  for (let i = 0; i < model.vertices.length; i += 3) {
    obj += `v ${model.vertices[i]} ${model.vertices[i + 1]} ${model.vertices[i + 2]}\n`;
  }

  // Export roof normals
  obj += "\n# Roof normals\n";
  for (let i = 0; i < model.normals.length; i += 3) {
    obj += `vn ${model.normals[i]} ${model.normals[i + 1]} ${model.normals[i + 2]}\n`;
  }

  // Export roof faces
  obj += "\n# Roof faces\n";
  obj += "g Roof\n";
  for (let i = 0; i < model.faces.length; i += 3) {
    const v1 = model.faces[i] + 1;
    const v2 = model.faces[i + 1] + 1;
    const v3 = model.faces[i + 2] + 1;
    obj += `f ${v1}//${v1} ${v2}//${v2} ${v3}//${v3}\n`;
  }

  return obj;
}
