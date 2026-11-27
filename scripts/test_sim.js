import { PhysicsEngine, GOLF_BAG } from '../src/physics/PhysicsEngine.js';

const club = GOLF_BAG['Dr'];
const params = PhysicsEngine.calculateLaunchParams({
  clubSpeedMph: 105,
  powerFactor: 1.0,
  efficiency: 1.0,
  pathDeviationDeg: 0,
  clubFaceAngle: 0
}, club, club.attackAngle);

const res = PhysicsEngine.simulateTrajectory(params, { windSpeed: 0, windDir: 0, temp: 20, altitude: 0 });

console.log('Path total points:', res.path.length);
console.log('p[0]:', res.path[0]);
console.log('p[last]:', res.path[res.path.length - 1]);
console.log('res.carryDistance:', res.carryDistance);
console.log('res.totalDistance:', res.totalDistance);
console.log('res.lateralDeviation:', res.lateralDeviation);
