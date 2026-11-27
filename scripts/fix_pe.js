import fs from 'fs';
let c = fs.readFileSync('src/physics/PhysicsEngine.js', 'utf8');
c = c.replace(/window\.PhysicsEngine = PhysicsEngine;/, 'if (typeof window !== "undefined") window.PhysicsEngine = PhysicsEngine;');
fs.writeFileSync('src/physics/PhysicsEngine.js', c, 'utf8');
console.log('Fixed PhysicsEngine.js');
