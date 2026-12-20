export type HeroSlideEffectId =
  | 'ken-burns'
  | 'crossfade'
  | 'slide'
  | 'parallax-curtain'
  | 'zoom-out-fade'
  | 'blur-dissolve'
  | 'split-curtain'
  | 'iris-reveal'
  | 'cube-3d'
  | 'vertical-glide'
  | 'diagonal-wipe'
  | 'diamond-bloom'
  | 'cinema-bars'
  | 'zoom-in-punch'
  | 'flip-x-3d'
  | 'card-stack'
  | 'pan-left-zoom'
  | 'pan-right-zoom'
  | 'skew-glide'
  | 'rotate-zoom'
  | 'flash-exposure'
  | 'vintage-warm'
  | 'noir-to-color'
  | 'spotlight-corner'
  | 'bottom-rise-fade'
  | 'top-drop-curtain'
  | 'bottom-wipe-up'
  | 'bounce-settle'
  | 'prism-shift'
  | 'breathing-pulse';

export interface HeroSlideEffectOption {
  id: HeroSlideEffectId;
  number: string;
  nameTh: string;
  nameEn: string;
  descTh: string;
}

export const HERO_SLIDE_EFFECTS: HeroSlideEffectOption[] = [
  {
    id: 'ken-burns',
    number: '01',
    nameTh: 'เคนเบิร์นส์ ซูมภาพยนตร์',
    nameEn: 'Ken Burns Cinematic',
    descTh: 'เฟดละมุนพร้อมซูมเคลื่อนไหวช้าๆ แบบหนังโรงแรมหรู',
  },
  {
    id: 'crossfade',
    number: '02',
    nameTh: 'เฟดนุ่มละมุน',
    nameEn: 'Silky Crossfade',
    descTh: 'สลับภาพด้วยแสงเงาเฟดนุ่มนวลสบายตา',
  },
  {
    id: 'slide',
    number: '03',
    nameTh: 'สไลด์เลื่อนข้างนุ่มนวล',
    nameEn: 'Smooth Slide',
    descTh: 'เลื่อนภาพซ้าย-ขวาต่อเนื่องลื่นไหล 60fps',
  },
  {
    id: 'parallax-curtain',
    number: '04',
    nameTh: 'ม่านพารัลแลกซ์มีมิติ',
    nameEn: 'Parallax Curtain',
    descTh: 'ภาพใหม่รูดม่านเลื่อนทับพร้อมมิติความลึกด้านหลัง',
  },
  {
    id: 'zoom-out-fade',
    number: '05',
    nameTh: 'ซูมถอยเปิดตัวหรู',
    nameEn: 'Grand Zoom-Out',
    descTh: 'ภาพใหม่ค่อยๆ ซูมถอยจากระยะใกล้สู่เต็มเฟรมอย่างสง่างาม',
  },
  {
    id: 'blur-dissolve',
    number: '06',
    nameTh: 'เบลอละลายฟุ้งฝัน',
    nameEn: 'Dreamy Blur Dissolve',
    descTh: 'ละลายภาพเก่าแบบเบลอฟุ้งแล้วโฟกัสคมชัดเข้าสู่ภาพใหม่',
  },
  {
    id: 'split-curtain',
    number: '07',
    nameTh: 'เปิดม่านแยกกลาง',
    nameEn: 'Center Split Curtain',
    descTh: 'เปิดม่านแหวกจากกึ่งกลางขยายออกสองข้างอย่างโดดเด่น',
  },
  {
    id: 'iris-reveal',
    number: '08',
    nameTh: 'วงกลมขยายเปิดตัว',
    nameEn: 'Circular Iris Reveal',
    descTh: 'เอฟเฟกต์เลนส์วงกลมขยายจากตรงกลางเปิดตัวภาพถัดไป',
  },
  {
    id: 'cube-3d',
    number: '09',
    nameTh: 'พลิกมิติ 3D',
    nameEn: '3D Perspective Swing',
    descTh: 'หมุนพลิกมุมมองสามมิติมีลูกเล่นสะดุดตา',
  },
  {
    id: 'vertical-glide',
    number: '10',
    nameTh: 'สไลด์เลื่อนขึ้นแนวดิ่ง',
    nameEn: 'Vertical Elevator Glide',
    descTh: 'เลื่อนภาพขึ้น-ลงแนวดิ่งสไตล์นิตยสารบูทีค',
  },
  {
    id: 'diagonal-wipe',
    number: '11',
    nameTh: 'ม่านเฉียงซีนีม่า',
    nameEn: 'Diagonal Cinema Wipe',
    descTh: 'รูดม่านเฉียงพาดผ่านจากมุมจอสู่เต็มเฟรมอย่างมีสไตล์',
  },
  {
    id: 'diamond-bloom',
    number: '12',
    nameTh: 'เพชรขยายกลางภาพ',
    nameEn: 'Diamond Bloom',
    descTh: 'เปิดภาพด้วยกรอบทรงเพชรขยายตัวจากจุดกึ่งกลาง',
  },
  {
    id: 'cinema-bars',
    number: '13',
    nameTh: 'เปิดจอกว้างโรงหนัง',
    nameEn: 'Letterbox Cinema Open',
    descTh: 'แหวกขอบบน-ล่างแบบจอโรงภาพยนตร์เปิดตัวภาพใหม่',
  },
  {
    id: 'zoom-in-punch',
    number: '14',
    nameTh: 'ซูมพุ่งเข้าทรงพลัง',
    nameEn: 'Dynamic Zoom-In',
    descTh: 'ภาพใหม่ซูมพุ่งขยายเข้าหาสายตาแบบกระฉับกระเฉง',
  },
  {
    id: 'flip-x-3d',
    number: '15',
    nameTh: 'พลิกแนวดิ่ง 3D',
    nameEn: '3D Vertical Flip',
    descTh: 'เอียงพลิกภาพแกนนอนแบบสามมิติสุดล้ำ',
  },
  {
    id: 'card-stack',
    number: '16',
    nameTh: 'ซ้อนการ์ดพรีเมียม',
    nameEn: 'Luxury Card Stack',
    descTh: 'ภาพเก่าถอยลึกเข้าพื้นหลังขณะภาพใหม่เลื่อนซ้อนทับขึ้นมา',
  },
  {
    id: 'pan-left-zoom',
    number: '17',
    nameTh: 'แพนกล้องซ้ายพาโนรามา',
    nameEn: 'Panoramic Pan Left',
    descTh: 'กล้องแพนช้าๆ จากขวาไปซ้ายโชว์บรรยากาศมุมกว้าง',
  },
  {
    id: 'pan-right-zoom',
    number: '18',
    nameTh: 'แพนกล้องขวาพาโนรามา',
    nameEn: 'Panoramic Pan Right',
    descTh: 'กล้องแพนช้าๆ จากซ้ายไปขวาแบบวิดีโอพรีเซนต์รีสอร์ต',
  },
  {
    id: 'skew-glide',
    number: '19',
    nameTh: 'สไลด์เอียงสปีดโมเดิร์น',
    nameEn: 'Editorial Skew Glide',
    descTh: 'เลื่อนเอียงมีแรงเฉื่อยแบบโฆษณาแฟชั่นแล้วตั้งตรงคมกริบ',
  },
  {
    id: 'rotate-zoom',
    number: '20',
    nameTh: 'หมุนซูมเปิดตัว',
    nameEn: 'Swirl Zoom Reveal',
    descTh: 'หมุนเอียงเบาๆ พร้อมซูมเข้าจังหวะนุ่มนวล',
  },
  {
    id: 'flash-exposure',
    number: '21',
    nameTh: 'แฟลชกล้องสว่างวาบ',
    nameEn: 'Camera Flash Exposure',
    descTh: 'สว่างวาบคล้ายแสงแฟลชกล้องถ่ายภาพแล้วปรับสู่สีจริง',
  },
  {
    id: 'vintage-warm',
    number: '22',
    nameTh: 'แสงอุ่นโกลเด้นอาวร์',
    nameEn: 'Golden Hour Warmth',
    descTh: 'เปิดตัวด้วยโทนแสงสีทองอบอุ่นแล้วคลี่สู่สีสันสดใส',
  },
  {
    id: 'noir-to-color',
    number: '23',
    nameTh: 'ขาวดำสู่ภาพสีสด',
    nameEn: 'Noir to Vivid Color',
    descTh: 'ขึ้นภาพขาวดำคอนทราสต์หรูแล้วค่อยๆ เติมสีจริงอย่างมีเสน่ห์',
  },
  {
    id: 'spotlight-corner',
    number: '24',
    nameTh: 'สปอตไลต์กวาดมุมจอ',
    nameEn: 'Corner Spotlight Sweep',
    descTh: 'ลำแสงวงกลมกวาดเปิดจากมุมซ้ายบนขยายคลุมทั้งภาพ',
  },
  {
    id: 'bottom-rise-fade',
    number: '25',
    nameTh: 'ลอยขึ้นละมุน',
    nameEn: 'Floating Rise & Fade',
    descTh: 'ภาพใหม่ลอยขึ้นเบาๆ พร้อมเฟดเนียนตาแบบสถาปัตยกรรมหรู',
  },
  {
    id: 'top-drop-curtain',
    number: '26',
    nameTh: 'ม่านน้ำตกรูดลง',
    nameEn: 'Waterfall Curtain Drop',
    descTh: 'รูดม่านเปิดภาพจากขอบบนลงล่างอย่างนุ่มนวล',
  },
  {
    id: 'bottom-wipe-up',
    number: '27',
    nameTh: 'เปิดม่านจากขอบล่าง',
    nameEn: 'Horizon Wipe Up',
    descTh: 'เปิดม่านไต่ระดับจากขอบล่างขึ้นบนรับวิวท้องฟ้า',
  },
  {
    id: 'bounce-settle',
    number: '28',
    nameTh: 'สไลด์สปริงเด้งนุ่ม',
    nameEn: 'Spring Elastic Slide',
    descTh: 'เลื่อนเข้าที่พร้อมจังหวะสปริงยืดหยุ่นมีชีวิตชีวา',
  },
  {
    id: 'prism-shift',
    number: '29',
    nameTh: 'ปริซึมเลื่อนมิติ',
    nameEn: 'Prism Depth Shift',
    descTh: 'เลื่อนแนวทแยงพร้อมประกายแสงสว่างสร้างมิติหน้าจอ',
  },
  {
    id: 'breathing-pulse',
    number: '30',
    nameTh: 'หายใจผ่อนคลายสไตล์รีสอร์ต',
    nameEn: 'Resort Calm Breathing',
    descTh: 'ซูมเข้า-ออกนุ่มนวลเป็นจังหวะผ่อนคลายแบบพูลวิลล่า',
  },
];

const EFFECT_ID_SET = new Set<string>(HERO_SLIDE_EFFECTS.map((e) => e.id));

export function isValidHeroSlideEffect(val?: string | null): val is HeroSlideEffectId {
  return Boolean(val && EFFECT_ID_SET.has(val.trim()));
}

export function resolveHeroSlideEffect(raw?: string | null): HeroSlideEffectId {
  const clean = (raw || '').trim().toLowerCase();
  if (isValidHeroSlideEffect(clean)) {
    return clean;
  }
  if (clean === 'fade') return 'ken-burns';
  if (clean === 'none') return 'slide';
  return 'ken-burns';
}
