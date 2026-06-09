import * as Location from 'expo-location';

const MAX_WAIT_MS = 12000;
const GOOD_ACCURACY_METERS = 20;

export async function getAccurateGpsPosition(): Promise<Location.LocationObject> {
  const enabled = await Location.hasServicesEnabledAsync();
  if (!enabled) {
    throw new Error('Please turn on Location/GPS on your phone.');
  }

  let best: Location.LocationObject | null = null;
  let subscription: Location.LocationSubscription | null = null;

  const updateBest = (loc: Location.LocationObject) => {
    const accuracy = loc.coords.accuracy ?? Infinity;
    const bestAccuracy = best?.coords.accuracy ?? Infinity;
    if (!best || accuracy < bestAccuracy) {
      best = loc;
    }
    return accuracy;
  };

  try {
    const quick = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });
    updateBest(quick);
    if ((quick.coords.accuracy ?? Infinity) <= GOOD_ACCURACY_METERS) {
      return quick;
    }
  } catch {
    /* fall through to watch */
  }

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      subscription?.remove();
      if (best) resolve(best);
      else reject(new Error('Could not get a GPS fix. Please try again outdoors.'));
    }, MAX_WAIT_MS);

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        distanceInterval: 1,
        timeInterval: 1000,
      },
      (loc) => {
        const accuracy = updateBest(loc);
        if (accuracy <= GOOD_ACCURACY_METERS) {
          clearTimeout(timeout);
          subscription?.remove();
          resolve(loc);
        }
      }
    )
      .then((sub) => {
        subscription = sub;
      })
      .catch((err) => {
        clearTimeout(timeout);
        if (best) resolve(best);
        else reject(err);
      });
  });
}
