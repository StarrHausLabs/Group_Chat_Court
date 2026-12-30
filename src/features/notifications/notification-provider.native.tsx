import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { OneSignal, type NotificationClickEvent, type NotificationWillDisplayEvent } from 'react-native-onesignal';

import { useAuth } from '@/features/auth/auth-context';
import { NO_NOTIFICATIONS, NotificationContext } from '@/features/notifications/notification-context';
import { useOfferStore } from '@/features/notifications/store/offer-store';
import { apiPost } from '@/lib/api';

const appID = String(Constants.expoConfig?.extra?.oneSignalAppId ?? '');

/** Long enough for the stamp or the page change to finish before a dialog covers it. */
const OFFER_DELAY = 2500;

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, loading: signingIn } = useAuth();
  const userID = user?.id ?? null;
  const [hasPermission, setHasPermission] = useState(false);
  const [canAsk, setCanAsk] = useState(true);
  const [loading, setLoading] = useState(true);
  const [tapped, setTapped] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const read = async () => {
    setHasPermission(await OneSignal.Notifications.getPermissionAsync());
    setCanAsk(await OneSignal.Notifications.canRequestPermission());
    setLoading(false);
  };

  useEffect(() => {
    if (!appID) {
      console.log('Notifications are off: app.json has no oneSignalAppId.');
      setLoading(false);
      return;
    }
    const onShow = (e: NotificationWillDisplayEvent) => e.getNotification().display();
    const onChange = () => {
      read();
    };
    const onTap = (e: NotificationClickEvent) => {
      const data = e.notification.additionalData as { path?: unknown } | undefined;
      if (typeof data?.path === 'string' && /^\/case\/[\w-]+$/.test(data.path)) setTapped(data.path);
    };
    OneSignal.initialize(appID);
    read();
    OneSignal.Notifications.addEventListener('foregroundWillDisplay', onShow);
    OneSignal.Notifications.addEventListener('permissionChange', onChange);
    OneSignal.Notifications.addEventListener('click', onTap);
    return () => {
      OneSignal.Notifications.removeEventListener('foregroundWillDisplay', onShow);
      OneSignal.Notifications.removeEventListener('permissionChange', onChange);
      OneSignal.Notifications.removeEventListener('click', onTap);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!appID || signingIn) return;
    if (userID) OneSignal.login(userID);
    else OneSignal.logout();
  }, [userID, signingIn]);

  // Schedules anything this phone would have missed while notifications were off.
  useEffect(() => {
    if (userID && hasPermission) apiPost('/court/notifications/sync').catch(() => {});
  }, [userID, hasPermission]);

  // A tapped notification waits here until its owner is signed in and the screens are up.
  useEffect(() => {
    if (!tapped || !userID) return;
    const wait = setTimeout(() => {
      setTapped(null);
      router.push(tapped as Href);
    }, 0);
    return () => clearTimeout(wait);
  }, [tapped, userID]);

  const requestPermission = async () => {
    const allowed = await OneSignal.Notifications.requestPermission(true);
    await read();
    return allowed;
  };

  const offer = async () => {
    if (await OneSignal.Notifications.getPermissionAsync()) return;
    if (!(await OneSignal.Notifications.canRequestPermission())) return;
    useOfferStore.getState().markOffered();
    // Apple wants a single way on to its own prompt; Google wants a way to say no here.
    const go = { text: 'Continue', onPress: () => void requestPermission() };
    Alert.alert(
      'Find out how it ends',
      'Get a notification when the verdict is in, the other side answers, or a summons is about to run out. Change it any time on your Profile.',
      Platform.OS === 'ios' ? [go] : [{ text: 'Not now', style: 'cancel' }, go],
    );
  };

  const offerOnce = () => {
    if (useOfferStore.getState().offered) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void offer(), OFFER_DELAY);
  };

  const value = appID
    ? {
        hasPermission,
        permissionDenied: !hasPermission && !canAsk,
        loading,
        isWeb: false,
        requestPermission,
        offerOnce,
        sendTag: (key: string, tag: string) => OneSignal.User.addTag(key, tag),
        deleteTag: (key: string) => OneSignal.User.removeTag(key),
      }
    : { ...NO_NOTIFICATIONS, isWeb: false };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
