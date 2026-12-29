/* Original MarkNet CAD symbols: schematic, not certified standard symbols. */
(function(root,factory){const v=factory();if(typeof module==='object')module.exports=v;else root.MarkNetCadCatalog=v;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const categories=[
 ['CCTV','#1575c7','Monitoring CCTV'],['SSWIN','#dc2626','SSWiN'],['SKD','#b76a16','Kontrola dostępu'],['LAN','#8353c3','Sieci LAN / Wi-Fi'],['FIBER','#ad377c','Światłowody'],['RACK','#087e91','Szafy, obudowy, zasilanie'],['SSP','#d32f2f','SSP / ppoż.'],['TEL','#54728b','Telefonia / domofony'],['AUTO','#786139','Automatyka / BMS'],['CABLE','#626d7a','Trasy i infrastruktura']
].map(([id,color,name])=>({id,color,name}));
const library=[];
function add(category,lines){for(const line of lines.trim().split('\n')){const [id,label,code,shape,extra='']=line.trim().split('|');library.push({id,category,label,code,shape,extra,color:categories.find(c=>c.id===category).color});}}
add('CCTV',`cam-bullet|Kamera tubowa IP|CAM|bullet|camera
cam-dome|Kamera kopułkowa|DOM|dome|camera
cam-turret|Kamera turret|TUR|dome|camera
cam-ptz|Kamera obrotowa PTZ|PTZ|ptz|camera
cam-fisheye|Kamera panoramiczna 360°|360|ptz|camera
cam-multi|Kamera wieloprzetwornikowa|MULTI|ptz|camera
cam-box|Kamera kompaktowa BOX|BOX|bullet|camera
cam-thermal|Kamera termowizyjna|TERM|bullet|camera
cam-lpr|Kamera ANPR / LPR|LPR|bullet|camera
cam-coax|Kamera analogowa|AHD|bullet|camera
cam-interior|Kamera miniaturowa|MINI|dome|camera
cam-mast|Słup kamerowy|SŁ|pole
cam-bracket|Uchwyt kamery|UCH|bracket
cam-junction|Puszka kamerowa|PK|box
cam-ir|Oświetlacz IR|IR|light
cam-mic|Mikrofon CCTV|MIC|mic
nvr|Rejestrator NVR|NVR|rackunit
dvr|Rejestrator DVR / XVR|DVR|rackunit
vms|Serwer VMS|VMS|server
monitor|Monitor dozoru|MON|monitor
decoder|Dekoder wideo|DEC|box
encoder|Enkoder wideo|ENC|box
joystick|Pulpit sterujący PTZ|JOY|console
poe-ext|Extender PoE|EXT|box`);
add('SSWIN',`pir|Czujka ruchu PIR|PIR|sensor|detector
dual|Czujka dualna PIR + MW|DUAL|sensor|detector
pir-360|Czujka sufitowa 360°|PIR360|roundsensor|detector
pir-curtain|Czujka kurtynowa|KUR|sensor|detector
outdoor-pir|Czujka zewnętrzna|PIR-Z|sensor|detector
contact|Kontaktron drzwiowy|KM|contact
contact-heavy|Kontaktron bramowy|KMB|contact
glass|Czujka zbicia szyby|GB|sensor
shock|Czujka wibracyjna|VIB|sensor
seismic|Czujka sejsmiczna|SEIS|sensor
flood|Czujka zalania|WOD|roundsensor
gas|Czujka gazu|GAZ|roundsensor
co|Czujka tlenku węgla|CO|roundsensor
ir-beam|Bariera podczerwieni|IR-B|beam
panic|Przycisk napadowy|NAP|button
panic-wireless|Przycisk bezprzewodowy|NAP-W|button
alarm-panel|Centrala alarmowa|CA|panel
alarm-keypad|Manipulator LCD|MAN|keypad
alarm-keypad-touch|Manipulator dotykowy|TCH|keypad
input-expander|Ekspander wejść|EXP-I|board
output-expander|Ekspander wyjść|EXP-O|board
wireless-hub|Kontroler systemu bezprzewodowego|RF|antenna
radio-repeater|Retransmiter radiowy|REP|antenna
siren-out|Sygnalizator zewnętrzny|SY-Z|siren
siren-in|Sygnalizator wewnętrzny|SY-W|siren
alarm-gsm|Moduł GSM / LTE|GSM|antenna
alarm-ip|Moduł komunikacji IP|ETH|board
alarm-psu|Zasilacz buforowy|ZB|power
tamper|Styk sabotażowy|TMP|contact
alarm-box|Obudowa centrali SSWiN|OB-CA|cabinet
alarm-battery|Akumulator 12 V|AKU|battery`);
add('SKD',`reader|Czytnik kart RFID|RFID|reader
reader-pin|Czytnik kart z klawiaturą|PIN|keypad
reader-bio|Czytnik biometryczny|BIO|reader
reader-long|Czytnik dalekiego zasięgu UHF|UHF|antenna
access-panel|Kontroler przejścia|KD|panel
access-exp|Ekspander przejść|KD-EX|board
exit|Przycisk wyjścia|EXIT|button
exit-touch|Bezdotykowy przycisk wyjścia|TOUCH|button
breakglass|Przycisk awaryjny wyjścia|AW|breakglass
door-contact|Kontaktron drzwi KD|K-D|contact
lock|Elektrozaczep|EZ|lock
maglock|Zwora elektromagnetyczna|ZE|lock
bolt|Rygiel elektryczny|RYG|lock
motor-lock|Zamek elektromechaniczny|ZEM|lock
turnstile|Kołowrót / bramka obrotowa|BR|turnstile
gate|Brama automatyczna|BRM|gate
barrier|Szlaban|SZL|barrier
loop|Pętla indukcyjna|PLI|loop
gate-photocell|Fotokomórka|FOTO|beam
door-actuator|Automat drzwiowy|AD|box
access-psu|Zasilacz kontrolera|Z-KD|power
access-enclosure|Obudowa kontrolera|OB-KD|cabinet`);
add('LAN',`switch-access|Switch dostępowy|SW|switch
switch-poe|Switch PoE|SW-P|switch
switch-managed|Switch zarządzalny L2|SW-L2|switch
switch-core|Switch rdzeniowy L3|SW-L3|switch
switch-industrial|Switch przemysłowy DIN|SW-DIN|switch
switch-5|Switch 5-portowy|SW5|switch
switch-8|Switch 8-portowy|SW8|switch
switch-16|Switch 16-portowy|SW16|switch
switch-24|Switch 24-portowy|SW24|switch
switch-48|Switch 48-portowy|SW48|switch
router|Router|RTR|router
firewall|Firewall / UTM|FW|firewall
gateway|Bramka sieciowa|GW|router
ap|Access point sufitowy|AP|wifi
ap-wall|Access point naścienny|AP-W|wifi
ap-out|Access point outdoor|AP-Z|wifi
ap-sector|Stacja sektorowa|SEKT|antenna
radio-link|Radiolinia PtP|PTP|antenna
lan-single|Gniazdo RJ45 pojedyncze|1RJ|socket
lan-double|Gniazdo RJ45 podwójne|2RJ|socket
lan-floor|Gniazdo podłogowe RJ45|FB|socket
lan-patch|Patchpanel miedziany|PP|patch
poe-injector|Adapter / injector PoE|POE|power
lan-converter|Konwerter mediów|MC|box
server|Serwer fizyczny|SRV|server
nas|Macierz / NAS|NAS|server
pc|Komputer / stacja robocza|PC|monitor
printer|Drukarka sieciowa|PRN|box
terminal|Terminal operatorski|HMI|monitor
iot-gateway|Bramka IoT|IOT|antenna
lte-router|Router LTE / 5G|5G|router
antenna-lte|Antena LTE / 5G|ANT|antenna
patch-outlet|Punkt dystrybucyjny|PD|box`);
add('FIBER',`fiber-odf|Przełącznica ODF|ODF|patch
fiber-patch|Panel światłowodowy|PP-FO|patch
fiber-box|Mufa / UMB światłowodowa|MUFA|box
fiber-junction|Puszka zakończenia światłowodu|P-FO|box
fiber-socket|Gniazdo światłowodowe|G-FO|socket
fiber-splice|Spaw światłowodowy|SPAW|contact
fiber-splitter|Splitter optyczny|SPL|split
fiber-sfp|Moduł SFP / SFP+|SFP|board
fiber-olt|OLT|OLT|rackunit
fiber-ont|ONT / ONU|ONT|box
fiber-media|Konwerter optyczny|FO-MC|box
fiber-cassette|Kaseta spawów|KAS|box
fiber-slack|Zapas kabla światłowodowego|ZAP|loop`);
add('RACK',`rack-4|Szafa 19″ 4U|R4|cabinet
rack-6|Szafa 19″ 6U|R6|cabinet
rack-9|Szafa 19″ 9U|R9|cabinet
rack-12|Szafa 19″ 12U|R12|cabinet
rack-15|Szafa 19″ 15U|R15|cabinet
rack-18|Szafa 19″ 18U|R18|cabinet
rack-22|Szafa 19″ 22U|R22|cabinet
rack-27|Szafa 19″ 27U|R27|cabinet
rack-32|Szafa 19″ 32U|R32|cabinet
rack-42|Szafa 19″ 42U|R42|cabinet
rack-47|Szafa 19″ 47U|R47|cabinet
rack-10|Szafka 10″|R10"|cabinet
cabinet-ip65|Szafa zewnętrzna IP65|IP65|cabinet
cabinet-ss|Szafa sterownicza|SS|cabinet
cabinet-din|Obudowa DIN|DIN|cabinet
cabinet-metal|Obudowa metalowa centrali|OB-M|cabinet
cabinet-plastic|Obudowa tworzywowa|OB-P|cabinet
cabinet-junction|Skrzynka rozgałęźna|SR|box
cabinet-telecom|Skrzynka teletechniczna|ST|cabinet
ups-1u|UPS rack 1U|UPS1|power
ups-2u|UPS rack 2U|UPS2|power
ups-tower|UPS tower|UPS-T|power
ups-battery|Moduł bateryjny UPS|BAT|battery
battery|Akumulator|AKU|battery
psu12|Zasilacz 12 V|12V|power
psu24|Zasilacz 24 V|24V|power
psu48|Zasilacz 48 V|48V|power
psu-din|Zasilacz DIN|Z-DIN|power
pdu|Listwa PDU 230 V|PDU|patch
distribution|Rozdzielnica elektryczna|RE|cabinet
fuse|Wyłącznik nadprądowy|MCB|board
surge|Ogranicznik przepięć|SPD|power
earth|Punkt uziemienia|PE|earth
fan|Panel wentylacyjny|FAN|fan
rack-shelf|Półka rack|PÓŁ|rackunit
rack-organizer|Organizer kabli 1U|ORG|patch
rack-blank|Zaślepka rack|BLK|rackunit`);
add('SSP',`smoke|Optyczna czujka dymu|DYM|roundsensor
heat|Czujka temperatury|TEMP|roundsensor
smoke-heat|Czujka multisensorowa|MULTI|roundsensor
flame|Czujka płomienia|FL|roundsensor
linear-smoke|Czujka liniowa dymu|LDM|beam
aspiration|Czujka zasysająca ASD|ASD|box
rop|Ręczny ostrzegacz pożarowy|ROP|breakglass
fire-panel|Centrala SSP|CSP|panel
fire-repeater|Panel wyniesiony SSP|PW|keypad
fire-module|Moduł wejścia/wyjścia SSP|MIO|board
fire-isolator|Izolator zwarć|IZ|board
fire-siren|Sygnalizator akustyczny SSP|SAP|siren
fire-strobe|Sygnalizator optyczny|SO|light
fire-combo|Sygnalizator optyczno-akustyczny|SOA|siren
fire-door|Trzymacz drzwi pożarowych|TD|lock
fire-damper|Klapa odcinająca|KL|gate
fire-vent|Centrala oddymiania|COD|panel
fire-vent-button|Przycisk oddymiania|PO|button
fire-power|Zasilacz ppoż.|ZP|power
fire-evac|Głośnik DSO|DSO|speaker
fire-mic|Mikrofon strażaka DSO|MS|mic
fire-bell|Dzwonek alarmowy|DZW|siren`);
add('TEL',`phone|Telefon IP|TEL|phone
phone-analog|Telefon analogowy|TEL-A|phone
pbx|Centrala telefoniczna|PBX|rackunit
ata|Bramka analogowa ATA|ATA|box
intercom|Domofon audio|DOM|speaker
video-intercom|Wideodomofon|VID|monitor
door-station|Stacja bramowa|SB|keypad
indoor-station|Monitor wewnętrzny|MW|monitor
sip-gateway|Bramka SIP|SIP|router
speaker|Głośnik naścienny|GŁ|speaker
speaker-ceiling|Głośnik sufitowy|GS|roundsensor
amplifier|Wzmacniacz PA|AMP|rackunit
microphone|Mikrofon przywoławczy|MIC|mic`);
add('AUTO',`plc|Sterownik PLC|PLC|board
io|Moduł wejść/wyjść|IO|board
relay|Przekaźnik|K|board
contactor|Stycznik|ST|board
bms|Kontroler BMS|BMS|panel
thermo|Czujnik temperatury / wilgotności|TH|roundsensor
pressure|Czujnik ciśnienia|P|roundsensor
meter|Licznik energii|ME|monitor
water-meter|Wodomierz impulsowy|WM|roundsensor
motion-auto|Czujnik obecności|PRES|sensor
light-sensor|Czujnik natężenia światła|LUX|roundsensor
actuator|Siłownik|ACT|board
valve|Zawór sterowany|V|gate
damper|Przepustnica|DAM|gate
motor|Silnik|M|roundsensor
vfd|Falownik|VFD|box
modbus|Bramka Modbus|MB|router
knx|Aktor KNX|KNX|board
zigbee|Koordynator Zigbee|ZB|antenna
mqtt|Bramka MQTT|MQTT|router
operator|Panel operatorski HMI|HMI|monitor`);
add('CABLE',`tray-junction|Rozgałęzienie koryta|T|split
tray-cross|Krzyżowanie tras|X|cross
tray-up|Pion kablowy w górę|UP|arrowup
tray-down|Pion kablowy w dół|DN|arrowdown
wall-pass|Przepust przez ścianę|PŚ|wallpass
floor-pass|Przepust stropowy|PS|wallpass
fire-pass|Przepust ogniochronny|EI|wallpass
inspection|Rewizja trasy|REV|box
pull-box|Puszka przeciągowa|PP|box
manhole|Studnia kablowa|SK|cabinet
handhole|Studzienka teletechniczna|ST|box
splice-box|Punkt rozgałęzienia|PR|split
reserve|Zapas kabla|ZAP|loop
earthing-bar|Szyna wyrównawcza|SW|earth
cable-end|Zakończenie przewodu|END|contact
cable-tag|Oznacznik przewodu|TAG|tag
ceiling-point|Punkt instalacji sufitowej|SUF|roundsensor`);
// Model/series names from manufacturer catalogs. Symbol drawings are schematic, not product artwork.
function brandItems(brand,category,shape,code,models,series=''){
 for(const model of models.split('|').map(s=>s.trim()).filter(Boolean)){
  const id='brand-'+brand.toLowerCase().replace(/[^a-z0-9]/g,'-')+'-'+(series?series+'-':'')+model;
  library.push({id,category,label:[brand,series,model].filter(Boolean).join(' '),code,shape,brand,model:[series,model].filter(Boolean).join(' '),extra:'',color:categories.find(c=>c.id===category).color});
 }
}
brandItems('MikroTik','LAN','switch','MT-SW', 'CRS106-1C-5S|CRS109-8G-1S-2HnD-IN|CRS112-8G-4S-IN|CRS112-8P-4S-IN|CRS125-24G-1S-IN|CRS125-24G-1S-RM|CRS125-24G-1S-2HnD-IN|CRS210-8G-2S+IN|CRS212-1G-10S-1S+IN|CRS226-24G-2S+IN|CRS226-24G-2S+RM|CRS304-4XG-IN|CRS305-1G-4S+IN|CRS306-6S|CRS309-1G-8S+IN|CRS310-1G-5S-4S+IN|CRS310-8G+2S+IN|CRS312-4C+8XG-RM|CRS317-1G-16S+RM|CRS318-16P-2S+OUT|CRS318-1Fi-15Fr-2S-OUT|CRS320-8P-8B-4S+RM|CRS326-24G-2S+IN|CRS326-24G-2S+RM|CRS326-24S+2Q+RM|CRS326-4C+20G+2Q+RM|CRS328-24P-4S+RM|CRS328-4C-20S-4S+RM|CRS354-48G-4S+2Q+RM|CRS354-48P-4S+2Q+RM|CRS504-4XQ-IN|CRS510-8XS-2XQ-IN|CRS518-16XS-2XQ-RM|CRS520-4XS-16XQ-RM|CSS106-5G-1S|CSS106-1G-4P-1S|CSS610-8G-2S+IN|CSS610-8P-2S+IN|CSS318-16G-2S+IN|CSS326-24G-2S+RM|RB260GS|RB260GSP|netPower 16P|netPower 15FR|netPower Lite 7R|netFiber 9|FiberBox|GPERx6|seria CRS – inny model|seria CSS – inny model');
brandItems('MikroTik','LAN','router','MT-RTR','CCR2004-16G-2S+|CCR2116-12G-4S+|CCR2216-1G-12XS-2XQ|RB5009UG+S+IN|RB5009UPr+S+IN|RB4011iGS+RM|Chateau 5G R17 ax|inny router');
const aruba={
 'CX 4100i':'JL817A JL818A',
 'CX 5420':'S0U67A S0U55A S0U63A S0U64A S0U65A S0U75A S0U72A S0U78A S0U58A S0U73A S0U74A S0U71A S0U76A S0U70A S0U77A S0U60A S0U61A S0U62A S0U66A S0U68A',
 'CX 6000':'R8N85A R8N86A R8N87A R8N88A R8N89A R9Y03A S4R20A S4R21A S4R22A S4R23A S4R24A S4R25A S4R26A S4R27A S4R29A',
 'CX 6100':'JL675A JL676A JL677A JL678A JL679A',
 'CX 6200':'JL724A JL725A JL726A JL727A JL728A R8Q67A R8Q68A R8Q69A R8Q70A R8Q71A R8V08A R8V09A R8V10A R8V11A R8V12A R8Q72A JL724B JL725B JL726B JL727B JL728B S0M81A S0M82A S0M83A S0M84A S0M85A S0M86A S0M87A S0M88A S0M89A S0M90A S0G13A S0G14A S0G15A S0G16A S0G17A',
 'CX 6300':'JL658A JL659A JL660A JL661A JL662A JL663A JL664A JL665A JL666A JL667A JL668A JL762A R8S89A R8S90A R8S91A R8S92A S0E91A S0X44A S3L75A S3L76A S3L77A S4P41A S4P42A S4P43A S4P44A S4P45A S4P46A S4P47A S4P48A',
 'CX 6400':'R0X31A R0X38B R0X38C R0X39B R0X39C R0X40B R0X40C R0X41A R0X41C R0X42A R0X42C R0X43A R0X43C R0X44A R0X44C R0X45A R0X45C R0X26A R0X27A JL741A S0E48A S1T83A',
 'CX 8100':'R9W94A R9W95A R9W96A R9W97A',
 'CX 8320':'JL479A JL579A JL581A',
 'CX 8325':'JL624A JL625A JL626A JL627A',
 'CX 8325H':'S4B20A S4B21A S4B22A S4B23A S2T42A S2T46A S2T47A S2T48A',
 'CX 8325P':'S0G12A S4A48A',
 'CX 8360':'JL700A JL701A JL702A JL703A JL706A JL707A JL708A JL709A JL710A JL711A JL700C JL701C JL702C JL703C JL706C JL707C JL708C JL709C JL710C JL711C JL704C JL705C JL719C JL718C JL717C JL720C JL722C JL721C',
 'CX 8400':'JL366A JL363A JL687A',
 'CX 9300':'R9A29A R9A30A R8Z96A S0F81A S0F82A S0F83A',
 'CX 9300S':'S0F81A S0F82A S0F83A S0F84A S0F85A S0F86A S0F88A S0F95A S0F96A',
 'CX 10000':'R8P13A R8P14A','CX 10040':'S4R58A S4R59A',
 '2530':'J9772A J9773A J9774A J9775A J9776A J9777A J9778A J9779A J9780A J9781A J9782A J9783A J9853A J9854A J9855A J9856A JL070A',
 '2540':'JL354A JL355A JL356A JL357A','2920':'J9726A J9727A J9728A J9729A J9836A',
 '2930F':'JL253A JL254A JL255A JL256A JL258A JL259A JL260A JL261A JL262A JL263A JL264A JL557A JL558A JL559A JL692A JL693A',
 '2930M':'JL319A JL320A JL321A JL322A JL323A JL324A R0M67A R0M68A',
 '3810':'JL071A JL072A JL073A JL074A JL075A JL076A',
 '5400R zl2':'J9821A J9822A J9850A J9851A JL001A JL002A JL003A JL095A'
};
for(const [series,skus] of Object.entries(aruba))brandItems('Aruba/HPE','LAN','switch','AR-SW',skus.split(' ').join('|')+'|inny model',series);
brandItems('Aruba/HPE','LAN','switch','AR-SW','1430|1830|1930|1960|inny model','Instant On');
brandItems('Hikvision','LAN','switch','HK-SW','DS-3E0105P-E/M(C)|DS-3E0105P-E(B)|DS-3E0106P-E/M(B)|DS-3E0106HP-E|DS-3E0109P-E/M(B)|DS-3E0109P-E/M(C)|DS-3E0109P-E(C)|DS-3E0310P-E/M(B)|DS-3E0310HP-E(C)|DS-3E0318P-E/M(C)|DS-3E0318P-E(C)|DS-3E0326P-E/M(C)|DS-3E0326P-E(C)|DS-3E0505HP-E|DS-3E0505P-E/M(B)|DS-3E0505P-E(B)|DS-3E0510P-E/M|DS-3E0510HP-E|DS-3E0510P-E/M(B)|DS-3E0510P-E(B)|DS-3E0518P-E/M(B)|DS-3E0518P-E(B)|DS-3E0526P-E/M(B)|DS-3E0526P-E(B)|DS-3E0520HP-E|DS-3E0528HP-E|DS-3E1105P-EI/M|DS-3E1106P-EI/M|DS-3E1309P-EI/M|DS-3E1310P-EI/M|DS-3E1318P-EI/M|DS-3E1326P-EI/M|DS-3E1505P-EI/M|DS-3E1506P-EI/M|DS-3E1510P-EI/M|DS-3E1518P-EI/M|DS-3E1526P-EI/M|DS-3E1105P-EI|DS-3E1106P-EI|DS-3E1106HP-EI|DS-3E1309P-EI|DS-3E1310HP-EI|DS-3E1318P-EI|DS-3E1326P-EI|DS-3E1505P-EI|DS-3E1506P-EI|DS-3E1510P-EI|DS-3E1518P-EI|DS-3E1526P-EI|DS-3E1508-EI|DS-3E1516-EI|DS-3E1524-EI|DS-3E1510P-SI|DS-3E1518P-SI|DS-3E1526P-SI|DS-3E1552P-SI|DS-3E2528|DS-3E2736-HI-24F8T4X|DS-3E2728-HI-24T4X|DS-3E3740|DS-3E3756TF|DS-3E05xx seria gigabit|DS-3E23xx seria zarządzalna|DS-3E25xx seria zarządzalna|DS-3T03xx seria przemysłowa|DS-3E inny model');
brandItems('Dahua','LAN','switch','DH-SW','PFS3226-24ET-240|PFS3010-8ET-65|PFS3006-4ET-36|PFS3117-16ET-135|PFS3218-16ET-135|PFS3110-8ET1GT1GF-96|PFS3210-8ET2GF-96|S3006-4ET-60|S3228-24GT-375|S3228-24GT-240|S3220-16GT-240|S3220-16GT-190|S3226-24ET-375|S3226-24ET-240|S3218-16ET-135|S3226-24ET-360|S3218-16ET-240|S3218-16ET-190|S4100-8ET2GT-96-C|S4100-4ET2ET-60-C|S4101-16ET2GF-240-C|S4101-24ET2GF-360-C|S4100-8GT1GT-96-C|S4100-4GT2GT-60-C|S5428-12GF12GT4XF|S5428-24GT4XF|AS5500-48GF4XF|S6500-48XF2QF|S5500-48GT4XF-E|S5500-24GF4XF-E|PFS5452-48GT4XF-400|S5600-48GT4XF|PFS5936-24GF8GT4XF|PFS5428-24GT|S5500-24GF4XF|S5500-48GT4GF|PFS3005-5GT-L|PFS3009-8ET-96|PFS3005-4ET-60|PFS3006-4ET-60|PFS3008-8ET-60|PFS3009-8ET1GT-96|PFS3010-8ET-96|PFS4218-16ET-190|PFS4218-16ET-240|PFS4226-24ET-240|PFS4226-24ET-360|PFS3010-8GT-96|PFS3006-4GT-60|PFS4212-8GT-96|PFS3008-8GT-96|PFS3008-8GT-60|PFS3110-8ET-96|PFS3106-4ET-60|PFS3103-1GT1ET-60|PFS3409-4GT-96|PFS3211-8GT-120|PFS4204-2GT-DP|PFS4420-16GT-DP|PFS4207-4GT-DP|PFS4410-6GT-DP|PFS4210-8GT-DP|PFS3 – inny model|PFS4 – inny model|switch przemysłowy – inny model|switch zarządzalny – inny model|switch rdzeniowy – inny model');
brandItems('ATTE','LAN','switch','AT-SW','xPoE-3-10|xPoE-4-11A-HS|APT-3-11|APT-4-11-CA1|APT-4-11|APT-5-50|APT-3-50|xPoE-3-11A|xPoE-5-50-OF|xPoE-10-20A-OF|xPoE-6-11-S2|xPoE-6-11-OF|IPB-5-10A-OF|IPB-5-10A-S4|SWPS-4-11-DIN4|xPoE – inny model|APT – switch PoE|IPB – Basic PoE|IPM – midspan PoE|AEPI – power injector');
brandItems('ATTE','LAN','box','AT-CONV','xCOAX – LAN i PoE po koncentryku|ETH – 2WIRE LAN i PoE');
brandItems('ATTE','FIBER','box','AT-FO','xFIBER – mediakonwerter SFP');
brandItems('ATTE','RACK','power','AT-PWR','xUPS – bufor PoE|IP – system zasilania IP|IPUPS – zasilanie UPS IP|IPP – ochrona przepięciowa|AF – dystrybucja zasilania|APS – zasilacz|AUPS – zasilacz buforowy|AZAS – zasilacz transformatorowy|ASDC – przetwornica obniżająca|ASDIC – obniżająca izolowana|ASUC – podwyższająca|ASUIC – podwyższająca izolowana|AVC – specjalna|AVIC – specjalna izolowana|SDIP – obniżająca IP|SUIP – podwyższająca IP');
brandItems('ATTE','RACK','cabinet','AT-BOX','ABOX S 150×110×70|ABOX M 190×140×70|ABOX L 240×190×90|ABOX XL 300×220×120|ABOX E 250×200×85|ABOX F 300×320×90|ABOX H 450×400×140|ABOX R5U|ABOX DIN70|ABOX – inny model');
brandItems('ATTE','RACK','bracket','AT-ADD','ADD – uchwyt / blacha|SET – zestaw');
const line=(x1,y1,x2,y2)=>({t:'l',x1,y1,x2,y2}), rect=(x,y,w,h)=>({t:'r',x,y,w,h}), circ=(x,y,r)=>({t:'c',x,y,r}), poly=(...p)=>({t:'p',p}), tx=(x,y,s,size=4)=>({t:'t',x,y,s,size});

// SATEL hardware entries from Polish product sitemaps (excluding software/firmware).
function satelItems(category,shape,code,type,models){for(const model of models.split('|'))library.push({id:'satel-'+model.toLowerCase(),category,label:'SATEL '+model+' · '+type,code,shape,brand:'SATEL',model,extra:code==='PIR'||code==='DUAL'||code==='PIR360'?'detector':'',color:categories.find(c=>c.id===category).color});}
satelItems("AUTO","box","AUT","Moduł automatyki","ADC-200|ARC-200|ARSC-200|ATX-200|KNX-BIN24|KNX-BSA12H|KNX-BSA12L|KNX-DIM21|KNX-PS640|KNX-SA24|KNX-SA41|KNX-USB");
satelItems("RACK","battery","ZAS","Zasilanie / akumulator","BAT-ER-36|ER34615|HOLDER-ER");
satelItems("RACK","box","OBU","Obudowa / akcesorium","HOLDER-A|OBU-M-LCD|OBU-M-LCD-S|OBU-M-LED|OBU-M-LED-S|OMI-1|OMI-2|OMI-3|OMI-4|OMI-5|OMI-5-DIN|OMI-5-PI|OPU-1-A|OPU-1-B|OPU-2-A|OPU-2-B|OPU-3-P|OPU-4-P|OPU-4-PW|OPU-PIN|OPX-1|OPX-1-B|OPX-1-DG|OPX-1-GY|OPXM-1|OPXM-1-B|OPXM-1-DG|OPXM-1-GY");
satelItems("RACK","power","ZAS","Zasilanie / akumulator","APS-055|APS-1012|APS-1412|APS-15|APS-30|APS-30-S|APS-412|APS-524|APS-612|APS-724|ZB-1|ZB-2");
satelItems("SKD","panel","KD","Kontroler / moduł KD","ACCO-KP|ACCO-KP-PS|ACCO-KP2|ACCO-KPWG|ACCO-KPWG-PS|ACCO-USB|ACCO-USB-CZ|INT-IORS|INT-PP|INT-R|INT-RX-S|OP-KT-1|OP-KT-2|PK-01|SO-MF3-B|SO-MF3-W|SO-PRG-B|SZW-02");
satelItems("SKD","panel","KD-CA","Centrala KD","ACCO-NT|ACCO-NT2");
satelItems("SKD","reader","KD-C","Czytnik / terminal KD","ACCO-KLCDR-BG|ACCO-KLCDR-BW|ACCO-KLCDR-W|ACCO-SCR-BG|CR-MF3|CZ-DALLAS|CZ-EMM|CZ-EMM2|CZ-EMM3|CZ-EMM4|CZ-USB-1|INT-SZ-BL|INT-SZ-GR|INT-SZK-GR");
satelItems("SKD","tag","KD-T","Transponder KD","BR-STD-1|BR-STD-2|BR-STD-3|KT-STD-1|KT-STD-2|MC-DF3-2|MC-SRV-8|MK-DF3-4|PAS-DALLAS");
satelItems("SSP","box","SSP","Moduł / akcesorium SSP","ACSP-ETH|ACSP-RSI|APSP-402|CSP-AKU|CSP-ETH|CSP-FUSE|DB-100|DB-400|DB-400-R|DPL-REFL-1|DPL-REFL-4|DPL-TEST|MIO-400|MIO-411|MLB-400|PDB-100|PSP-104|PSP-108|PSP-204|PSP-208|ROP-BS|ROP-BT|ROP-FLAP|ROP-GLASS|ROP-KEY|ROP-KEY-U|ROP-PLASTIC|SPP-X50|SPP-X50-W|VIRTUAL-PSP|WZ-100|WZ-110|WZ-400");
satelItems("SSP","button","ROP","Ręczny ostrzegacz pożarowy","ROP-100-PL|ROP-101-PL|ROP-110-PL|ROP-111-PL|ROP-400-PL|ROP-401-PL");
satelItems("SSP","panel","CSP","Centrala SSP","ACSP-402|CSP-104|CSP-108|CSP-204|CSP-208");
satelItems("SSP","roundsensor","CZ-F","Czujka SSP","DCP-100|DCP-400|DMP-100|DMP-400|DPL-400|DPL-400-B|DPL-RLY|DPL-RLY-B|DRP-100|DRP-400");
satelItems("SSP","siren","S-F","Sygnalizator SSP","SOP-450|SOP-450-PL|SOP-450-W|SPP-100|SPP-101|SPP-110|SPP-110-A|SPP-110-W|SPP-111|SPP-111-W|SPP-400|SPP-400-W|SPP-401|SPP-401-W|SPP-450|SPP-450-W");
satelItems("SSWIN","antenna","AKC","Akcesorium","ANT-868|ANT-900-1800|ANT-GSM-E|ANT-GSM-I|ANT-LTE-I|ANT-LTE-O|ANT-OBU-Q|IPX-SMA");
satelItems("SSWIN","beam","BAR","Bariera podczerwieni","ACTIVA-2|ACTIVA-2-BR|ACTIVA-3|ACTIVA-3-BR|ACTIVA-4|ACTIVA-4-BR|ACTIVA-5|ACTIVA-5-BR|ACTIVA-6|ACTIVA-6-BR|ACTIVA-7|ACTIVA-7-BR|ACTIVA-8|ACTIVA-8-BR");
satelItems("SSWIN","box","AKC","Akcesorium","ACTIVA-D|ACTIVA-K|AOCD-CL|CT-CL|CT-CL2|CZ-EMM-POD|DB9F-RJ-KPL|DB9FC-RJ-KPL|DS-T1|DS-T2|FPX-1|FPX-1-BR|FPX-1-DG|GKX-1|LR-CL|LR-CL2|MIC-1|MLT-POD|MP-1|MZ-1-CT|MZ-1-L|MZ-1-S|MZ-2-CT|MZ-2-L|MZ-2-S|MZ-3-CT|MZ-3-L|MZ-3-S|OPC-1-DG|OPC-2-DG|OPC-3-DG|OPC-4-DG|OPC-5-DG|OPT-1|PIN5-PIN5|PIN5-RJ-TTL|RJ-PIN3|RJ-PIN5|RJ-PIN5-LCD|RS232-RSTTL|SDR-18|USB-RS|USB-RS232");
satelItems("SSWIN","box","KOM","Moduł komunikacyjny","DT-1|ETHM-1|ETHM-1-PLUS|ETHM-2|ETHM-A|GPRS-A|GPRS-A-LTE|GSM-X|GSM-X-ETH|GSM-X-LTE|GSM-X-PSTN|INT-GSM|INT-GSM-LTE|INT-VG|INT-VMG|ISDN-MOD|ISDN-SEP|MDM56-BO|MDM56-CA|MDM56-PC|MICRA|VIVER");
satelItems("SSWIN","box","MOD","Ekspander / moduł systemowy","ACU-220|ACU-280|ACX-210|ACX-220|ARF-200|ARU-200|BTM-KNX|CA-64-ADR|CA-64-ADR-MOD|CA-64-E|CA-64-EPS|CA-64-O-OC|CA-64-O-R|CA-64-O-ROC|CA-64-OPS-OC|CA-64-OPS-R|CA-64-OPS-ROC|CA-64-PP|INT-ADR|INT-AV|INT-AVT|INT-E|INT-FI|INT-KNX|INT-KNX-2|INT-O|INT-ORS|INT-RS|INT-RS-PLUS|MRU-300|MTX-300|PERFECTA-RF|VERSA-MCU");
satelItems("SSWIN","box","STER","Sterowanie bezprzewodowe","ART-200|ART-210|ASW-200-E|ASW-200-F|ASW-210|ASW-220|RE-1K|RE-2K|RE-4K|RK-1K|RK-2K|RK-4K|RK-4K-SMA|RX-1K|RX-2K|RX-4K|RX2-1K|RX2-2K|RX2-4K|RX2-4K-SMA|RX2-P|RXH-1K|RXH-2K|RXH-4K");
satelItems("SSWIN","bracket","AKC","Akcesorium","BRACKET-A|BRACKET-B|BRACKET-C|BRACKET-C-DG|BRACKET-C-GY|BRACKET-D|BRACKET-D-DG|BRACKET-E|BRACKET-E-1|BRACKET-E-1-GY|BRACKET-E-2A|BRACKET-E-2A-GY|BRACKET-E-2B|BRACKET-E-2B-GY|BRACKET-E-3|BRACKET-E-3-GY|BRACKET-E-4|BRACKET-E-4-GY|BRACKET-E-5|BRACKET-E-5-GY|BRACKET-E-6|HOLDER-A2|HOOD-A|HOOD-C|HOOD-C-DG|HOOD-C-GY");
satelItems("SSWIN","button","NAP","Przycisk alarmowy","MPB-300|PB-10|PNK-1");
satelItems("SSWIN","button","STER","Sterowanie bezprzewodowe","APB-200|APB-210|APT-200|APT-210|MPT-300|MPT-350|P-2|P-4|T-1|T-2|T-4");
satelItems("SSWIN","contact","KM","Kontaktron / czujka uniwersalna","ACD-220|ACD-220-BR|ACD-220-DG|AXD-200|AXD-200-BR|AXD-200-DG|B-1|B-1-BR|B-1F|B-1F-BR|B-1M|B-1M-BR|B-1P|B-1P-BR|B-1PT|B-1PT-BR|B-1S|B-1S-BR|B-1T|B-1T-BR|B-2|B-2-BR|B-21|B-21-BR|B-2FL|B-2FL-BR|B-2FLF|B-2FLF-BR|B-2S|B-2S-BR|B-2T|B-2T-BR|B-3|B-3A|B-3CM|B-3CS|B-4L|B-4M|B-4S|K-1|K-1-2E|K-1-2E-BR|K-1-BR|K-2|K-2-2E|K-2-2E-BR|K-2-BR|K-3|K-3-2E|MMD-300|MMD-300-BR|MMD-302|MMD-302-BR|MXD-300|MXD-300-BR|S-1|S-1-BR|S-2|S-2-BR|S-3|S-4|S-4-BR|S-4-DG|XD-2|XD-2-BR|XD-2-DG|XD-2L|XD-2L-BR|XD-2L-DG");
satelItems("SSWIN","keypad","MAN","Manipulator / obsługa systemu","AKP-200-B|AKP-200-W|CA-64-PTSA|INT-KLCD-BL|INT-KLCD-GR|INT-KLCD-W|INT-KLCDK-GR|INT-KLCDL-BL|INT-KLCDL-GR|INT-KLCDR-BL|INT-KLCDR-GR|INT-KLCDR-W|INT-KLCDS-BL|INT-KLCDS-GR|INT-KLFR-B|INT-KLFR-BSB|INT-KLFR-SSW|INT-KLFR-W|INT-KLFR-WSW|INT-KSG-B|INT-KSG-BSB|INT-KSG-SSW|INT-KSG-W|INT-KSG-WSW|INT-KSG2R-B|INT-KSG2R-W|INT-KWRL-BSB|INT-KWRL-SSW|INT-KWRL-WSW|INT-KWRL2-B|INT-KWRL2-BSB|INT-KWRL2-SSW|INT-KWRL2-W|INT-KWRL2-WSW|INT-S-BL|INT-S-GR|INT-S-W|INT-SF-B|INT-SF-BSB|INT-SF-SSW|INT-SF-W|INT-SF-WSW|INT-SK-GR|INT-TSG-B|INT-TSG-BSB|INT-TSG-SSW|INT-TSG-W|INT-TSG-WSW|INT-TSG2-B|INT-TSG2-W|INT-TSG2R-B|INT-TSG2R-W|INT-TSH-B|INT-TSH-BSB|INT-TSH-SSW|INT-TSH-W|INT-TSH-WSW|INT-TSH2-B|INT-TSH210-B|INT-TSH210-W|INT-TSH2R-B|INT-TSH2R-W|INT-TSI-B|INT-TSI-BSB|INT-TSI-SSW|INT-TSI-W|INT-TSI-WSW|ISO-RS485|MKP-300|PRF-LCD|PRF-LCD-A2|PRF-LCD-WRL|USB-RS485|VERSA-KWRL2|VERSA-LCD-BL|VERSA-LCD-GR|VERSA-LCDM-WH|VERSA-LCDM-WRL|VERSA-LCDR-WH|VERSA-LED-BL|VERSA-LED-GR");
satelItems("SSWIN","panel","CA","Centrala alarmowa","HYBRID-128|HYBRID-128-PLUS|INTEGRA-128|INTEGRA-128-PLUS|INTEGRA-128-WRL|INTEGRA-24|INTEGRA-256-PLUS|INTEGRA-32|INTEGRA-64|INTEGRA-64-PLUS|PERFECTA-16|PERFECTA-16-LTE|PERFECTA-16-WRL|PERFECTA-32|PERFECTA-32-LTE|PERFECTA-32-WRL|PERFECTA-32-WRL-LTE|PERFECTA-64-M|PERFECTA-IP-32|PERFECTA-IP-32-WRL|PERFECTA-IP-64-M|PERFECTA-T-32|PERFECTA-T-32-WRL|SMART-HUB|SMART-HUB-PLUS|SMART-HUB-PLUS-LV|VERSA-10|VERSA-15|VERSA-5|VERSA-IP|VERSA-PLUS|VERSA-PLUS-LTE|WIRE-128");
satelItems("SSWIN","rackunit","MON","Urządzenie stacji monitorowania","SMET-256|SMET-PRO|STAM-1-K|STAM-1-P|STAM-1-PE|STAM-1-PTSA|STAM-1-R|STAM-1-RE|STAM-2-BE|STAM-2-BE-PRO|STAM-2-BT|STAM-BOX|STAM-IRS");
satelItems("SSWIN","reader","MAN","Manipulator / obsługa systemu","CR-MF5|INT-CR|INT-SCR-BL|SO-MF2-B|SO-MF2-W|SO-MF5-B|SO-MF5-W");
satelItems("SSWIN","roundsensor","DYM","Czujka dymu / ciepła","ASD-200|ASD-250|MSD-300|MSD-350|TSD-1");
satelItems("SSWIN","roundsensor","GAZ","Czujka gazu / CO","ACMD-200|DG-1-CO|DG-1-LPG|DG-1-ME|DG-1-TCM|DG-TEST-1|DG-TEST-2");
satelItems("SSWIN","roundsensor","PIR360","Czujka sufitowa","APC-200-R|APC-200-S|APMC-250-R|APMC-250-S|SLIM-R-DUAL|SLIM-R-DUAL-AC|SLIM-R-DUAL-LUNA|SLIM-R-DUAL-LUNA-BUS|SLIM-R-DUAL-PRO|SLIM-R-DUAL-PRO-BUS|SLIM-R-PIR|SLIM-R-PIR-AC|SLIM-R-PIR-LUNA|SLIM-R-PIR-LUNA-BUS|SLIM-R-PIR-PRO|SLIM-R-PIR-PRO-BUS|SLIM-S-DUAL|SLIM-S-DUAL-AC|SLIM-S-DUAL-LUNA|SLIM-S-DUAL-LUNA-BUS|SLIM-S-DUAL-PRO|SLIM-S-DUAL-PRO-BUS|SLIM-S-PIR|SLIM-S-PIR-AC|SLIM-S-PIR-LUNA|SLIM-S-PIR-LUNA-BUS|SLIM-S-PIR-PRO|SLIM-S-PIR-PRO-BUS");
satelItems("SSWIN","roundsensor","WOD","Czujka zalania","AFD-200|FD-1|FD-1-BR|MFD-300|MFD-300-BR");
satelItems("SSWIN","sensor","CZ","Czujka / czujnik","ADD-200|AOCD-260|ATPH-200|AUT-200|CD-2|CD-2-BR|CD-2-DG|SDA-250|TD-1|TESTER-INDIGO|TPH-2|VD-1|VD-1-BR");
satelItems("SSWIN","sensor","DUAL","Czujka dualna / ruchu","AGATE|AOD-210|AOD-210-GY|APMD-250|COBALT|COBALT-PLUS|COBALT-PRO|GREY|GREY-PLUS|NAVY|OPAL|OPAL-GY|OPAL-PLUS|OPAL-PLUS-GY|OPAL-PRO|OPAL-PRO-GY|SILVER|SLIM-DUAL|SLIM-DUAL-BUS|SLIM-DUAL-LUNA|SLIM-DUAL-LUNA-BUS|SLIM-DUAL-LUNA-PET|SLIM-DUAL-LUNA-PET-BUS|SLIM-DUAL-PET|SLIM-DUAL-PRO|SLIM-DUAL-PRO-BUS");
satelItems("SSWIN","sensor","GB","Czujka zbicia szyby","AGD-200|AGD-200-BR|AGD-200-DG|INDIGO|MAGENTA|MGD-300|MGD-300-BR");
satelItems("SSWIN","sensor","PIR","Czujka ruchu","AMBER|AMBER-2E|AOCAM-210|APCAM-200|APD-200|APD-200-PET|AQUA-LUNA|AQUA-PET|AQUA-PET-2E|AQUA-PLUS|AQUA-PLUS-2E|AQUA-PRO|AQUA-RING|AQUA-RING-S|AQUA-S|GRAPHITE|GRAPHITE-PET|IVORY|MPD-300|MPD-310|MPD-310-PET|SLIM-PIR|SLIM-PIR-BUS|SLIM-PIR-LUNA|SLIM-PIR-LUNA-BUS|SLIM-PIR-LUNA-PET|SLIM-PIR-LUNA-PET-BUS|SLIM-PIR-PET|SLIM-PIR-PRO|SLIM-PIR-PRO-BUS|TOPAZ|TOPAZ-PET");
satelItems("SSWIN","siren","SYG","Sygnalizator alarmowy","ASP-200-R|ASP-215-R|MSP-300-R|SD-3001-R|SD-6000-R|SOW-300-R|SP-4001-R|SP-4002-R|SP-4003-R|SP-4004-R|SP-4006-R|SP-500-R|SP-6500-R|SPL-2010-R|SPL-2030-R|SPL-5010-R|SPL-5020-R|SPL-TO|SPLZ-1011-R|SPW-100|SPW-150|SPW-210-R|SPW-220-R|SPW-250-R|SX6-TO");
const shapes={
 bullet:[rect(-10,-5,16,10),poly(6,-5,12,-8,12,8,6,5),line(-8,0,4,0)],
 dome:[circ(0,0,9),line(-8,0,8,0),circ(3,3,3)],
 ptz:[circ(0,0,10),circ(0,0,5),line(0,-10,0,-13)],
 pole:[circ(0,0,8),line(-10,0,10,0),line(0,-10,0,10)],
 bracket:[poly(-10,-8,-10,9,10,9),circ(7,6,2)],
 sensor:[rect(-8,-8,16,16),poly(-7,-3,0,5,7,-3),line(-5,-5,5,-5)],
 roundsensor:[circ(0,0,9),circ(0,0,3)],
 contact:[rect(-10,-3,7,6),rect(3,-3,7,6),line(-3,0,3,0)],
 beam:[rect(-12,-5,5,10),rect(7,-5,5,10),line(-7,-2,7,-2),line(-7,2,7,2)],
 button:[rect(-8,-8,16,16),circ(0,0,4)],breakglass:[rect(-9,-9,18,18),poly(-6,4,-2,-4,1,3,6,-5)],
 box:[rect(-10,-7,20,14),line(-10,-7,-5,-2),line(10,7,5,2)],
 cabinet:[rect(-11,-9,22,18),rect(-8,-6,16,12),line(7,-2,7,2)],
 board:[rect(-11,-7,22,14),rect(-4,-3,8,6),...[-7,-3,1,5,9].map(x=>line(x,-7,x,-4))],
 panel:[rect(-11,-9,22,18),rect(-8,-6,16,5),...[-5,0,5].map(x=>circ(x,3,1.3))],
 keypad:[rect(-8,-11,16,22),rect(-5,-8,10,4),...[-1,3,7].flatMap(y=>[-4,0,4].map(x=>circ(x,y,0.9)))],
 siren:[poly(-9,-4,0,-8,8,-4,8,5,-9,5,-9,-4),line(-6,8,5,8),line(10,-6,13,-8),line(10,0,14,0),line(10,6,13,8)],
 light:[circ(0,0,5),...Array.from({length:8},(_,i)=>{let a=i*Math.PI/4;return line(7*Math.cos(a),7*Math.sin(a),11*Math.cos(a),11*Math.sin(a));})],
 mic:[rect(-3,-8,6,11),poly(-7,0,-7,6,0,9,7,6,7,0),line(0,9,0,13)],
 monitor:[rect(-11,-8,22,14),line(0,6,0,10),line(-6,10,6,10)],
 console:[rect(-11,-7,22,14),circ(4,0,4),line(4,0,7,-5),circ(-5,-1,1),circ(-5,3,1)],
 switch:[rect(-13,-6,26,12),...[-9,-5,-1,3,7].map(x=>rect(x,-2,3,4)),circ(11,0,1)],
 patch:[rect(-13,-5,26,10),...[-10,-6,-2,2,6,10].map(x=>rect(x,-2,2,4))],
 rackunit:[rect(-13,-5,26,10),circ(10,0,1.2),line(-10,0,6,0)],
 server:[rect(-10,-10,20,20),line(-10,-3,10,-3),line(-10,4,10,4),circ(7,-6,1),circ(7,0,1),circ(7,7,1)],
 power:[rect(-11,-8,22,16),poly(-1,-6,-5,1,1,1,-1,7,6,-2,0,-2,-1,-6)],
 battery:[rect(-10,-7,20,14),rect(10,-3,3,6),line(-5,-3,-5,3),line(-8,0,-2,0),line(4,0,8,0)],
 earth:[line(0,-10,0,0),line(-10,0,10,0),line(-6,4,6,4),line(-3,8,3,8)],
 fan:[circ(0,0,10),circ(0,0,2),...Array.from({length:3},(_,i)=>{let a=2*Math.PI*i/3;return poly(0,0,8*Math.cos(a),8*Math.sin(a),5*Math.cos(a+.8),5*Math.sin(a+.8),0,0);})],
 reader:[rect(-7,-10,14,20),rect(-3,-5,6,8),line(-4,6,4,6)],
 lock:[rect(-8,-2,16,11),poly(-5,-2,-5,-8,5,-8,5,-2),circ(0,3,1.5)],
 turnstile:[circ(0,0,9),line(0,0,0,-9),line(0,0,8,4),line(0,0,-8,4)],
 gate:[rect(-12,-6,24,12),...[-6,0,6].map(x=>line(x,-6,x,6))],
 barrier:[rect(-10,-5,5,10),line(-5,-2,12,-2),line(-5,2,12,2)],
 loop:[rect(-10,-8,20,16),rect(-7,-5,14,10)],
 wifi:[circ(0,6,1.6),poly(-10,-3,-6,-7,0,-9,6,-7,10,-3),poly(-6,1,-3,-2,0,-3,3,-2,6,1)],
 antenna:[line(0,8,0,-8),poly(-8,-5,0,-10,8,-5),poly(-5,0,0,-3,5,0),line(-5,8,5,8)],
 router:[rect(-12,-7,24,14),line(-8,0,8,0),poly(-5,-3,-8,0,-5,3),poly(5,-3,8,0,5,3)],
 firewall:[rect(-10,-8,20,16),line(-10,-2,10,-2),line(-10,3,10,3),line(-3,-8,-3,-2),line(4,-2,4,3),line(-3,3,-3,8)],
 socket:[rect(-8,-8,16,16),poly(-4,-4,4,-4,4,2,2,2,2,5,-2,5,-2,2,-4,2,-4,-4)],
 split:[line(-12,0,0,0),line(0,0,9,-7),line(0,0,9,7),circ(0,0,2)],
 cross:[line(-11,0,11,0),line(0,-11,0,11),circ(0,0,3)],
 arrowup:[circ(0,0,9),line(0,6,0,-5),poly(-4,-1,0,-5,4,-1)],
 arrowdown:[circ(0,0,9),line(0,-6,0,5),poly(-4,1,0,5,4,1)],
 wallpass:[rect(-5,-10,10,20),line(-12,0,12,0),line(-7,-4,7,4)],
 tag:[poly(-10,-5,5,-5,11,0,5,5,-10,5,-10,-5),circ(7,0,1.2)],
 phone:[rect(-8,-10,16,20),rect(-5,-7,10,6),poly(-5,2,-5,6,5,6,5,2)],
 speaker:[poly(-9,-3,-4,-3,4,-8,4,8,-4,3,-9,3,-9,-3),poly(7,-5,10,0,7,5)],
};
// Distinct MarkNet plan symbols; IDs are stable for existing projects.
Object.assign(shapes,{
 alarmPir:[poly(-9,-9,-9,9,7,0,-9,-9),poly(8,-7,11,-4,12,0,11,4,8,7)],
 alarmDual:[poly(-9,-9,-9,9,7,0,-9,-9),line(-12,-9,-12,9),poly(8,-7,11,-4,12,0,11,4,8,7)],
 alarmCeiling:[circ(0,0,8),circ(0,0,3),line(0,-12,0,-8),line(0,8,0,12),line(-12,0,-8,0),line(8,0,12,0)],
 alarmCurtain:[poly(-10,-8,-10,8,0,0,-10,-8),poly(0,0,12,-2,12,2,0,0)],
 alarmGlass:[rect(-8,-10,16,20),poly(0,-10,-4,-1,4,2,-1,10),line(-4,-1,-8,4),line(4,2,8,-4)],
 alarmShock:[rect(-12,-7,24,14),poly(-10,0,-7,0,-4,-4,0,4,4,-4,7,4,10,0)],
 alarmSiren:[poly(-12,-4,-6,-4,3,-9,3,9,-6,4,-12,4,-12,-4),poly(6,-6,9,0,6,6),poly(9,-9,13,0,9,9)],
 alarmSirenOut:[poly(-12,-4,-6,-4,3,-9,3,9,-6,4,-12,4,-12,-4),poly(6,-6,9,0,6,6),poly(9,-9,13,0,9,9),line(-12,-12,3,-12),line(-12,12,3,12)],
});
const alarmTypes={
 pir:['alarmPir','PIR'],dual:['alarmDual','DUAL'],'pir-360':['alarmCeiling','PIR360'],'pir-curtain':['alarmCurtain','CK'],'outdoor-pir':['alarmPir','PIR-Z'],contact:['contact','K'],'contact-heavy':['contact','K-B'],glass:['alarmGlass','GB'],shock:['alarmShock','CW'],panic:['button','PN'],'panic-wireless':['button','PN-W'],'alarm-keypad':['keypad','M'],'alarm-keypad-touch':['keypad','M-T'],'input-expander':['board','EXP'],'siren-in':['alarmSiren','SW'],'siren-out':['alarmSirenOut','SZ']
};
const byAlarmCode={PIR:'pir',DUAL:'dual',PIR360:'pir-360',KM:'contact',GB:'glass',NAP:'panic',MAN:'alarm-keypad'};
for(const d of library){
 if(d.category!=='SSWIN')continue;
 let type=alarmTypes[d.id]?d.id:byAlarmCode[d.code];
 if(d.brand==='SATEL'){
  if(/^(AGATE|CD-2|AOCD-260)(-|$)/.test(d.model))type='pir-curtain';
  else if(/^(VD-1|AVD-200)(-|$)/.test(d.model))type='shock';
  else if(/^SPW-/.test(d.model))type='siren-in';
  else if(/^SP-|^SD-|^SPL-/.test(d.model))type='siren-out';
  else if(/^INT-E$|^CA-64-E(PS)?$/.test(d.model))type='input-expander';
 }
 if(type&&alarmTypes[type]){[d.shape,d.code]=alarmTypes[type];if(['pir','dual','pir-360','pir-curtain','outdoor-pir'].includes(type))d.extra='detector';}
}
const byId=Object.fromEntries(library.map(x=>[x.id,x]));
const cables=[
 ['TRAY-60','Koryto 60 mm','CABLE','#707e90'],['TRAY-100','Koryto 100 mm','CABLE','#707e90'],['TRAY-200','Koryto 200 mm','CABLE','#707e90'],['TRAY-300','Koryto 300 mm','CABLE','#707e90'],['LADDER','Drabinka kablowa','CABLE','#707e90'],['CONDUIT','Rura / peszel','CABLE','#707e90'],
 ['UTP5','UTP kat. 5e','LAN','#8353c3'],['UTP6','UTP kat. 6','LAN','#8353c3'],['FTP6','F/UTP kat. 6','LAN','#8353c3'],['SFTP6A','S/FTP kat. 6A','LAN','#8353c3'],['CAT7','S/FTP kat. 7','LAN','#8353c3'],['COAX','Przewód koncentryczny','CCTV','#1575c7'],['ALARM4','YTDY 4×0,5','SSWIN','#198754'],['ALARM6','YTDY 6×0,5','SSWIN','#198754'],['ALARM8','YTDY 8×0,5','SSWIN','#198754'],['LIYCY','LiYCY ekranowany','AUTO','#786139'],['RS485','Magistrala RS-485','AUTO','#786139'],['KNX','KNX TP','AUTO','#786139'],['BUS','Magistrala alarmowa / KD','SKD','#2563eb'],['FIRE','Przewód ppoż. HTKSH','SSP','#d32f2f'],['FIRE-E','Przewód ognioodporny','SSP','#d32f2f'],['FO-OS2','Światłowód jednomodowy OS2','FIBER','#ad377c'],['FO-OM3','Światłowód wielomodowy OM3','FIBER','#ad377c'],['FO-OM4','Światłowód wielomodowy OM4','FIBER','#ad377c'],['YDYP-3X15','YDYp 3×1,5','RACK','#f57c00'],['YDYP-3X25','YDYp 3×2,5','RACK','#f57c00'],['YDY-3X15','YDY 3×1,5','RACK','#f57c00'],['YDY-3X25','YDY 3×2,5','RACK','#f57c00'],['YDY-5X15','YDY 5×1,5','RACK','#f57c00'],['YDY-5X25','YDY 5×2,5','RACK','#f57c00'],['PWR230','Przewód zasilający 230 V','RACK','#f57c00'],['PWR24','Przewód zasilający DC','RACK','#f57c00'],['TEL','Przewód telefoniczny','TEL','#54728b'],['SPEAKER','Przewód głośnikowy','TEL','#54728b'],['OTHER','Inny przewód','CABLE','#626d7a']
].map(([id,label,category,color])=>({id,label,category,color}));
const cableById=Object.fromEntries(cables.map(c=>[c.id,c]));
function normalizeRouteColor(value){return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():null;}
function routeColor(route){return normalizeRouteColor(route?.color)||(Object.hasOwn(cableById,route?.cable)?cableById[route.cable].color:'#626d7a');}
// Legend entries reflect actual project devices, cable types and colors.
function legendRows(overlay){
 const rows=new Map(),add=(key,row)=>{if(rows.has(key))rows.get(key).count++;else rows.set(key,{...row,count:1});};
 for(const d of overlay.devices||[]){const def=Object.hasOwn(byId,d.symbol)&&byId[d.symbol];if(!def)continue;
  const model=[d.brand,d.model].filter(Boolean).join(' '),label=model||def.label;
  add(JSON.stringify(['device',def.category,def.shape,def.code,label]),{kind:'device',category:def.category,shape:def.shape,code:def.code,label,color:def.color});
 }
 for(const r of overlay.routes||[]){const def=Object.hasOwn(cableById,r.cable)&&cableById[r.cable];if(def){const color=routeColor(r),label=def.label+(color!==def.color?' ('+color.toUpperCase()+')':'');add('route:'+def.id+':'+color,{kind:'route',category:def.category,code:def.id,label,color});}}
 return [...rows.values()].sort((a,b)=>a.category.localeCompare(b.category)||a.kind.localeCompare(b.kind)||a.code.localeCompare(b.code)||a.label.localeCompare(b.label));
}
// One logical vector layout shared by the canvas, vector PDF and DXF.
const LEGEND_WIDTH=720;
function legendDrawing(overlay){
 const rows=legendRows(overlay),items=[],ink='#202c39',rule='#b7c1cb';
 const add=(p,color=ink)=>items.push({...p,color});
 const wrap=s=>{const out=[];let rest=String(s).replace(/[\r\n\t]/g,' ').trim();while(rest.length>58){let cut=rest.lastIndexOf(' ',58);if(cut<20)cut=58;out.push(rest.slice(0,cut));rest=rest.slice(cut).trim();}if(rest||!out.length)out.push(rest);return out;};
 add(tx(14,24,'LEGENDA PROJEKTU',18));add(tx(13,47,'Symbol',12));add(tx(87,47,'Kod',12));add(tx(207,47,'Opis / model',12));add(tx(662,47,'Ilość',12));add(line(0,54,LEGEND_WIDTH,54),rule);
 let y=54;
 for(const row of rows){
  const labels=wrap(row.label),h=Math.max(32,12+labels.length*16),mid=y+h/2,a=(x,b)=>[39+x*.8,mid+b*.8];
  if(row.kind==='route')add({...line(22,mid,56,mid),routeColor:true},row.color);
  else for(const s of shapes[row.shape]||shapes.box){
   if(s.t==='l')add(line(...a(s.x1,s.y1),...a(s.x2,s.y2)),row.color);
   else if(s.t==='r')add(rect(...a(s.x,s.y),s.w*.8,s.h*.8),row.color);
   else if(s.t==='c')add(circ(...a(s.x,s.y),s.r*.8),row.color);
   else if(s.t==='p'){const pts=[];for(let i=0;i<s.p.length;i+=2)pts.push(...a(s.p[i],s.p[i+1]));add(poly(...pts),row.color);}
   else if(s.t==='t')add(tx(...a(s.x,s.y),s.s,s.size*.8),row.color);
  }
  add({...tx(87,y+20,row.code,13),maxWidth:112});labels.forEach((v,i)=>add({...tx(207,y+20+i*16,v,13),maxWidth:447}));add({...tx(675,y+20,String(row.count),13),maxWidth:38});y+=h;add(line(0,y,LEGEND_WIDTH,y),rule);
 }
 if(!rows.length){add(tx(14,y+22,'Brak urządzeń i tras',13));y+=34;}
 const height=y+3;add(rect(0,0,LEGEND_WIDTH,height),ink);
 return {width:LEGEND_WIDTH,height,items};
}
function legendFits(placement,drawing,bounds){
 if(!placement)return true;const {x,y,width}=placement,h=width*drawing.height/drawing.width;const eps=Math.max(bounds[2]-bounds[0],bounds[3]-bounds[1])*1e-8;
 return x>=bounds[0]-eps&&y<=bounds[3]+eps&&x+width<=bounds[2]+eps&&y-h>=bounds[1]-eps;
}
function resizeSymbols(devices,ids,{size,factor}={}){
 if(!(Number.isFinite(size)&&size>0)&&!(size==null&&Number.isFinite(factor)&&factor>0))throw Error('Niepoprawny rozmiar.');
 const chosen=new Set(ids),updated=devices.map(d=>chosen.has(d.id)?{...d,size:Math.min(1e10,Math.max(1e-8,size??d.size*factor))}:d);
 return updated;
}
return {categories,library,byId,shapes,cables,legendRows,legendDrawing,legendFits,resizeSymbols,normalizeRouteColor,routeColor};
});
