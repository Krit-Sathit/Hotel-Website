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
  | 'vertical-glide';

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
