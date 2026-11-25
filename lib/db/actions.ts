'use server';

import { revalidatePath, updateTag } from 'next/cache';
import {
  updateHotelGeneralSettings,
  updateHotelTheme,
  updateHomepageLayout,
  saveHomepageSection,
  saveHeroSlides,
  saveRoom,
  deleteRoom,
  savePromotion,
  deletePromotion,
  restoreHiddenPromotions,
  restoreHiddenRooms,
  registerNewHotel,
  deleteHotel,
  getAllHotels,
  getHotelBySlug,
  getRooms,
  getMediaItems,
  saveMediaItem,
  updateMediaItemCategory,
  deleteMediaItem,
  saveMediaOrder,
  clearFlowStayCache,
  HotelTheme,
  Room,
  Promotion,
  HeroSlide,
} from './mock-data';
import { getVerifiedCmsSession, type CmsSessionPayload } from '@/lib/auth/cms-session';

async function requireAuthorizedHotelSession(targetHotelId?: string): Promise<CmsSessionPayload> {
  const session = await getVerifiedCmsSession();
  if (!session) {
    throw new Error('Authentication required. Please sign in to the CMS.');
  }

  if (session.role === 'super_admin' || !targetHotelId) {
    return session;
  }

  const assigned = (session.hotelId || '').trim().toLowerCase();
  const requested = targetHotelId.trim().toLowerCase();
  if (!assigned) {
    throw new Error('Forbidden: No hotel assigned to this account.');
  }

  if (assigned === requested) {
    return session;
  }

  const [assignedHotel, requestedHotel] = await Promise.all([
    getHotelBySlug(assigned),
    getHotelBySlug(requested),
  ]);

  if (
    assignedHotel &&
    requestedHotel &&
    (assignedHotel.id === requestedHotel.id || assignedHotel.slug === requestedHotel.slug)
  ) {
    return session;
  }

  throw new Error('Forbidden: You do not have permission to modify another hotel.');
}

function refreshHotelContent(hotelId?: string) {
  clearFlowStayCache(hotelId);
  try {
    updateTag('hotel-content');
  } catch {
    // ignore if outside Server Action context
  }
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/sites', 'layout');
}

// -----------------------------------------------------------------------------
// 1. GENERAL SETTINGS ACTIONS
// -----------------------------------------------------------------------------
export async function saveGeneralSettingsAction(
  hotelId: string,
  data: {
    name: string;
    email: string;
    phone: string;
    address: string;
    google_map_url: string;
    custom_domain: string;
    facebook: string;
    instagram: string;
    whatsapp: string;
    twitter: string;
    seo_title?: string;
    seo_description?: string;
  }
) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await updateHotelGeneralSettings(hotelId, {
      name: data.name,
      email: data.email,
      phone: data.phone,
      address: data.address,
      google_map_url: data.google_map_url,
      custom_domain: data.custom_domain || null,
      social_links: {
        facebook: data.facebook,
        instagram: data.instagram,
        whatsapp: data.whatsapp,
        twitter: data.twitter,
        seo_title: data.seo_title?.trim() || '',
        seo_description: data.seo_description?.trim() || '',
      },
    });

    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('saveGeneralSettingsAction error:', error);
    return { success: false, error: error.message };
  }
}

// -----------------------------------------------------------------------------
// 2. THEME CUSTOMIZATION ACTIONS
// -----------------------------------------------------------------------------
export async function saveThemeSettingsAction(hotelId: string, theme: Partial<HotelTheme>) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await updateHotelTheme(hotelId, theme);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('saveThemeSettingsAction error:', error);
    return { success: false, error: error.message };
  }
}

// -----------------------------------------------------------------------------
// 3. HOMEPAGE BUILDER LAYOUT ACTIONS
// -----------------------------------------------------------------------------
export async function saveHomepageLayoutAction(hotelId: string, layout: string[]) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await updateHomepageLayout(hotelId, layout);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('saveHomepageLayoutAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function saveAboutSectionAction(
  hotelId: string,
  content: {
    title: string;
    subtitle?: string;
    description: string;
    badge?: string;
    story2_title?: string;
    story2_description?: string;
    primary_image_url?: string;
    secondary_image_url?: string;
    features?: Array<{ title: string; desc: string; image_url?: string }>;
    highlights?: Array<{ icon: string; title: string; subtitle: string }>;
  }
) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await saveHomepageSection(hotelId, 'about', content);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('saveAboutSectionAction error:', error);
    return { success: false, error: error.message };
  }
}

// -----------------------------------------------------------------------------
// 4. HERO SLIDES MANAGER ACTIONS
// -----------------------------------------------------------------------------
export async function saveHeroSlidesAction(hotelId: string, slides: HeroSlide[]) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await saveHeroSlides(hotelId, slides);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('saveHeroSlidesAction error:', error);
    return { success: false, error: error.message };
  }
}

// -----------------------------------------------------------------------------
// 5. ROOMS MANAGER ACTIONS (CRUD)
// -----------------------------------------------------------------------------
export async function saveRoomAction(hotelId: string, roomData: Omit<Room, 'hotel_id'>) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    const room = await saveRoom(hotelId, roomData);
    refreshHotelContent(hotelId);
    return { success: true, room };
  } catch (error: any) {
    console.error('saveRoomAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteRoomAction(roomId: string, hotelId?: string, roomName?: string) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await deleteRoom(roomId, hotelId, roomName);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('deleteRoomAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function restoreHiddenRoomsAction(hotelId: string) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await restoreHiddenRooms(hotelId);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('restoreHiddenRoomsAction error:', error);
    return { success: false, error: error.message };
  }
}

// -----------------------------------------------------------------------------
// 6. PROMOTIONS MANAGER ACTIONS (CRUD)
// -----------------------------------------------------------------------------
export async function savePromotionAction(
  hotelId: string,
  promoData: Omit<Promotion, 'hotel_id'>
) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    const promotion = await savePromotion(hotelId, promoData);
    refreshHotelContent(hotelId);
    return { success: true, promotion };
  } catch (error: any) {
    console.error('savePromotionAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function deletePromotionAction(
  promoId: string,
  hotelId?: string,
  promoTitle?: string
) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await deletePromotion(promoId, hotelId, promoTitle);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('deletePromotionAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function restoreHiddenPromotionsAction(hotelId: string) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    await restoreHiddenPromotions(hotelId);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('restoreHiddenPromotionsAction error:', error);
    return { success: false, error: error.message };
  }
}

// -----------------------------------------------------------------------------
// 7. PLATFORM ONBOARDING ACTIONS (Tenant Creation)
// -----------------------------------------------------------------------------
export async function registerNewHotelAction(hotelName: string, slug: string, email: string) {
  try {
    const session = await requireAuthorizedHotelSession();
    if (session.role !== 'super_admin') {
      throw new Error('Only Super Admins can register additional hotels from dashboard actions.');
    }
    const hotelId = await registerNewHotel(hotelName, slug, email);
    refreshHotelContent(hotelId);
    return { success: true, hotelId };
  } catch (error: any) {
    console.error('registerNewHotelAction error:', error);
    return { success: false, error: error.message };
  }
}

// -----------------------------------------------------------------------------
// 8. DELETE HOTEL ACTION
// -----------------------------------------------------------------------------
export async function deleteHotelAction(hotelId: string) {
  try {
    const session = await requireAuthorizedHotelSession(hotelId);
    if (session.role !== 'super_admin') {
      throw new Error('Only Super Admins can delete hotels.');
    }
    await deleteHotel(hotelId);
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('deleteHotelAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function getAllHotelsAction() {
  try {
    const session = await requireAuthorizedHotelSession();
    const hotels = await getAllHotels();
    const visible =
      session.role === 'super_admin'
        ? hotels
        : hotels.filter((h) => h.id === session.hotelId || h.slug === session.hotelId);
    return { success: true, hotels: visible.map((h) => ({ id: h.id, name: h.name })) };
  } catch (error: any) {
    console.error('getAllHotelsAction error:', error);
    return { success: false, error: error.message, hotels: [] };
  }
}

// -----------------------------------------------------------------------------
// 9. MEDIA LIBRARY ACTIONS
// -----------------------------------------------------------------------------
export async function getMediaItemsAction(hotelId: string) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    const items = await getMediaItems(hotelId);
    return { success: true, items };
  } catch (error: any) {
    console.error('getMediaItemsAction error:', error);
    return { success: false, error: error.message, items: [] };
  }
}

export async function saveMediaItemAction(hotelId: string, data: any) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    const item = await saveMediaItem(hotelId, data);
    refreshHotelContent(hotelId);
    return { success: true, item };
  } catch (error: any) {
    console.error('saveMediaItemAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function updateMediaItemCategoryAction(mediaId: string, category: string) {
  try {
    await requireAuthorizedHotelSession();
    await updateMediaItemCategory(mediaId, category);
    refreshHotelContent();
    return { success: true };
  } catch (error: any) {
    console.error('updateMediaItemCategoryAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteMediaItemAction(mediaId: string) {
  try {
    await requireAuthorizedHotelSession();
    await deleteMediaItem(mediaId);
    refreshHotelContent();
    return { success: true };
  } catch (error: any) {
    console.error('deleteMediaItemAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function saveMediaOrderAction(ids: string[]) {
  try {
    await requireAuthorizedHotelSession();
    await saveMediaOrder(ids);
    refreshHotelContent();
    return { success: true };
  } catch (error: any) {
    console.error('saveMediaOrderAction error:', error);
    return { success: false, error: error.message };
  }
}

export async function associatePhotoWithRoomAction(
  hotelId: string,
  photoUrl: string,
  roomId: string | null
) {
  try {
    await requireAuthorizedHotelSession(hotelId);
    const roomsList = await getRooms(hotelId);
    const savePromises: Promise<Room>[] = [];

    for (const room of roomsList) {
      let changed = false;
      const gallery = room.gallery || [];

      if (roomId && room.id === roomId) {
        if (!gallery.includes(photoUrl)) {
          room.gallery = [...gallery, photoUrl];
          changed = true;
        }
      } else {
        if (gallery.includes(photoUrl)) {
          room.gallery = gallery.filter((url) => url !== photoUrl);
          changed = true;
        }
      }

      if (changed) {
        savePromises.push(saveRoom(hotelId, room));
      }
    }
    if (savePromises.length > 0) {
      await Promise.all(savePromises);
    }
    refreshHotelContent(hotelId);
    return { success: true };
  } catch (error: any) {
    console.error('associatePhotoWithRoomAction error:', error);
    return { success: false, error: error.message };
  }
}
