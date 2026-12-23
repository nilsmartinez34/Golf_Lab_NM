/**
 * Les parcours jouables. Pour en ajouter un : un fichier de trous, puis une ligne ici.
 *  - id       : identifiant court et définitif, les cartes enregistrées s'y rattachent
 *  - storage  : clé de la partie en cours dans le navigateur
 */
import * as pines from './course.js';
import * as islands from './courseIslands.js';
import * as sawgrass from './courseSawgrass.js';
import * as augusta from './courseAugusta.js';

const make = (id, { COURSE_NAME: name, HOLES: holes, COURSE_PAR: par }, note, storage) => ({
    id, name, holes, par, note, storage, length: holes.reduce((sum, hole) => sum + hole.length, 0)
});

export const COURSES = [
    make('pins', pines, 'Forêt et bord de mer', 'golf_lab_nm_scores_2'),
    make('archipel', islands, 'Expert : des îles, de l\'eau, du sable', 'golf_lab_nm_scores_archipel'),
    make('sawgrass', sawgrass, 'Inspiré de Sawgrass : marais, sable et green îlot', 'golf_lab_nm_scores_sawgrass'),
    make('augusta', augusta, 'Inspiré d’Augusta : forêt, azalées et dénivelés', 'golf_lab_nm_scores_augusta')
];

/** Parcours portant cet identifiant, le premier à défaut. */
export const courseById = (id) => COURSES.find((course) => course.id === id) ?? COURSES[0];
