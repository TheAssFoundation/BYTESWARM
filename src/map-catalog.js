'use strict';
// Shared by the palette builder and local lab. Four approved designs stay unchanged.
const BS_MAP_CATALOG=[
 ['cobalt','Cobalt Crossroads','Dark circuitry with broad stone avenues.','black_cobalt_',1,'','limestone_',0,'','#08132155'],
 ['sandstone','Desert Courtyard','Sandy courts, offset lanes and open fighting space.','sandstone_floor_',0,'','floor_sand_stone_',0,'','#21180844'],
 ['moss','Overgrown Ruins','Moss islands around winding dark-earth paths.','moss_',0,'','grey_dirt_',0,'_new','#06110c33'],
 ['marble','Midnight Marble','Dark blue plazas framed by pale marble paths.','white_marble_',0,'','marble_floor_',1,'','#10142655'],
 ['etched','Etched Circuit','Engraved stone with staggered service avenues.','etched_',0,'','rect_gray_',0,'_new','#101a2444'],
 ['crystal','Crystal Concourse','Crystal inlays around a diamond-shaped central court.','crystal_floor_',0,'','marble_floor_',1,'','#121a304d'],
 ['hive','Amber Hive','Amber cells divided by broad honeycomb-shaped paths.','hive_',0,'','sandstone_floor_',0,'','#22180944'],
 ['frozen','Frozen Exchange','Frosted paving with sweeping diagonal lanes.','frozen_',0,'','rect_gray_',0,'_new','#11223744'],
 ['mesh','Mesh Foundry','Metal grates and offset rectangular work courts.','mesh_',0,'_new','black_cobalt_',5,'','#151b2544'],
 ['volcanic','Ashworks','Cooled volcanic stone around concentric paved rings.','volcanic_floor_',0,'','rough_red_',0,'','#25111655'],
 ['vines','Vine Junction','Overgrown stone with meandering crossing trails.','floor_vines_',0,'_new','grey_dirt_b_',0,'','#101d1344'],
 ['tomb','Buried Archive','Weathered paving with long stepped corridors.','tomb_',0,'_new','limestone_',4,'','#251e1644'],
 ['mosaic','Mosaic Arcade','Mosaic islands inside offset circular courts.','mosaic_',0,'','black_cobalt_',5,'','#17152b66'],
 ['bog','Bog Causeway','Mottled green ground crossed by winding stone lanes.','bog_green_',0,'_new','rect_gray_',0,'_new','#0b211b55'],
 ['infernal','Infernal Plaza','Dark red masonry with broad radial approaches.','infernal_',1,'','grey_dirt_b_',0,'','#250f1b55'],
 ['pebble','Pebble Switchbacks','Pebbled ground with alternating wide stone bends.','pebble_brown_',0,'_new','sandstone_floor_',4,'','#231b1444'],
 ['serpent','Serpentine Court','Patterned stone with interlocking oval courts.','snake_',0,'','moss_',0,'','#101c1c44'],
 ['bones','Ossuary Gardens','Fossil-patterned paving around squared gardens.','green_bones_',1,'','grey_dirt_',4,'_new','#111f1755'],
 ['labyrinth','Labyrinth Commons','Maze-patterned floors with open zigzag avenues; no walls.','labyrinth_',0,'','limestone_',0,'','#1b182444'],
 ['demonic','Crimson Terminus','Crimson stone with a star-shaped central plaza.','demonic_red_',1,'','black_cobalt_',9,'','#26121a55']
].map((a,index)=>({id:a[0],name:a[1],description:a[2],base:[a[3],a[4],a[5]],accent:[a[6],a[7],a[8]],tint:a[9],approved:true}));
function bsMapAccentCell(index,gx,gy){
 const px=gx-32,py=gy-32,mod=(v,n)=>((v%n)+n)%n,band=(v,n,w=2)=>Math.min(mod(v,n),n-mod(v,n))<w;
 switch(index){
 case 0:return Math.abs(px)%16<2||Math.abs(py)%16<2;
 case 1:return gx%20<3||gy%16<3||(Math.abs(px)<6&&Math.abs(py)<6);
 case 2:return Math.abs(py-Math.sin(px*.19)*8)<3||Math.abs(px-Math.sin(py*.14)*7)<2;
 case 3:return !(Math.abs(px)%18<2||Math.abs(py)%18<2);
 case 4:return band(px+(Math.floor(gy/12)%2)*6,18)||band(py,12);
 case 5:return Math.abs(px)+Math.abs(py)<10||band(px+py,22)||band(px-py,22);
 case 6:{const row=Math.floor(gy/12),cx=mod(gx+(row%2)*10,20)-10,cy=mod(gy,12)-6;return Math.abs(cx)*.6+Math.abs(cy)>8}
 case 7:return band(px+py,16,2.5)||Math.abs(px-py)<2;
 case 8:return band(px,20)||band(py+(Math.floor(gx/20)%2)*8,16)||Math.abs(px)<5&&Math.abs(py)<5;
 case 9:return band(Math.hypot(px,py),13,2)||Math.abs(px)<2||Math.abs(py)<2;
 case 10:return band(py-7*Math.sin(px*.12),22,2.5)||Math.abs(px-5*Math.cos(py*.16))<2;
 case 11:return band(px+Math.floor(py/10)*4,20)||band(py,20);
 case 12:return Math.hypot(mod(gx+(Math.floor(gy/18)%2)*9,18)-9,mod(gy,18)-9)>6.5;
 case 13:return band(px-5*Math.sin(py*.10),18,2)||band(py+3*Math.sin(px*.16),24,2);
 case 14:return Math.hypot(px,py)<7||Math.abs(px)<2||Math.abs(py)<2||Math.abs(px-py)<2;
 case 15:return band(px+(Math.floor(gy/10)%2)*10,24,3)||band(py,10,1.5);
 case 16:return Math.abs(Math.hypot(px*.7,py)-15)<2||Math.abs(Math.hypot(px,py*.7)-15)<2||Math.abs(py)<2;
 case 17:return band(Math.max(Math.abs(px),Math.abs(py)),14,2)||Math.abs(px+py)<2;
 case 18:return band(px+Math.abs(mod(py,24)-12),24,2.5)||band(py,24);
 case 19:return Math.abs(px)+Math.abs(py)<9||Math.abs(px)<2||Math.abs(py)<2||Math.abs(px+py)<1.5||Math.abs(px-py)<1.5;
 default:throw Error('Unknown map layout '+index);
 }
}
if(typeof module!=='undefined')module.exports={BS_MAP_CATALOG,bsMapAccentCell};
