import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { gasStations } from '../data/gasStations';
import { useLocationTracking } from '../services/location';
import {
  clearPersistedFilters,
  loadFavorites,
  loadPersistedFilters,
  loadRecentSearches,
  saveFavorites,
  saveRecentSearches,
  saveSearchKeyword,
  saveSelectedFuel,
  saveShowOnlyFavorites,
  saveSortOrder,
} from '../services/storage';
import type { SortOrder, StationWithDistance } from '../types/station';
import { calculateDistanceKm } from '../utils/distance';
import FilterBar from '../components/FilterBar';
import InfoPanel from '../components/InfoPanel';
import SearchBar from '../components/SearchBar';
import StationList from '../components/StationList';
import StationMap from '../components/StationMap';

const openGoogleMaps = (station: StationWithDistance) => {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${
    station.latitude
  },${station.longitude}&destination_place_id=${encodeURIComponent(
    station.name,
  )}&travelmode=driving`;
  Linking.canOpenURL(url)
    .then(supported => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Alert.alert('구글 맵을 열 수 없습니다.');
      }
    })
    .catch(err => console.error('구글맵 연결 실패:', err));
};

const HomeScreen = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const [selectedFuel, setSelectedFuel] = useState<string>('전체');
  const [selectedStation, setSelectedStation] =
    useState<StationWithDistance | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<SortOrder>(null);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState<boolean>(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const flatListRef = useRef<FlatList<StationWithDistance>>(null);
  const hasAutoSelectedRef = useRef(false);
  const {
    currentPosition,
    followUserLocation,
    setFollowUserLocation,
    mapRef,
    moveMapTo,
  } = useLocationTracking();

  useEffect(() => {
    const hydrate = async () => {
      const [savedFavorites, savedRecent, persisted] = await Promise.all([
        loadFavorites(),
        loadRecentSearches(),
        loadPersistedFilters(),
      ]);

      if (savedFavorites) {
        setFavorites(savedFavorites);
      }
      if (savedRecent) {
        setRecentSearches(savedRecent);
      }
      if (persisted.selectedFuel) {
        setSelectedFuel(persisted.selectedFuel);
      }
      if (persisted.sortOrder) {
        setSortOrder(persisted.sortOrder);
      }
      if (persisted.showOnlyFavorites) {
        setShowOnlyFavorites(true);
      }
      if (persisted.searchKeyword) {
        setSearchKeyword(persisted.searchKeyword);
      }
    };

    hydrate();
  }, []);

  const toggleFavorite = async (stationId: string) => {
    const updatedFavorites = favorites.includes(stationId)
      ? favorites.filter(id => id !== stationId)
      : [...favorites, stationId];
    setFavorites(updatedFavorites);
    await saveFavorites(updatedFavorites);
  };

  const addRecentSearch = async (keyword: string) => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      return;
    }
    const updated = [
      trimmed,
      ...recentSearches.filter(k => k !== trimmed),
    ].slice(0, 5);
    setRecentSearches(updated);
    await saveRecentSearches(updated);
  };

  const deleteRecentSearch = (keyword: string) => {
    const updated = recentSearches.filter(k => k !== keyword);
    setRecentSearches(updated);
    saveRecentSearches(updated);
  };

  const filteredStations = useMemo<StationWithDistance[]>(
    () =>
      gasStations
        .map(station => ({
          ...station,
          distance: currentPosition
            ? calculateDistanceKm(currentPosition, station)
            : 0,
        }))
        .filter(
          station =>
            selectedFuel === '전체' || station.fuelType === selectedFuel,
        )
        .filter(station => station.name.includes(searchKeyword))
        .filter(station =>
          showOnlyFavorites ? favorites.includes(station.id) : true,
        )
        .sort((a, b) => {
          if (sortOrder === 'asc') {
            return a.price - b.price;
          }
          if (sortOrder === 'desc') {
            return b.price - a.price;
          }
          return a.distance - b.distance;
        }),
    [
      currentPosition,
      selectedFuel,
      searchKeyword,
      showOnlyFavorites,
      favorites,
      sortOrder,
    ],
  );

  const suggestions = useMemo(
    () =>
      searchKeyword.length > 0
        ? gasStations.filter(s => s.name.includes(searchKeyword)).slice(0, 5)
        : [],
    [searchKeyword],
  );

  // Auto-select nearest station once on initial position acquisition
  useEffect(() => {
    if (!currentPosition || hasAutoSelectedRef.current) {
      return;
    }
    hasAutoSelectedRef.current = true;

    if (filteredStations.length === 0) {
      return;
    }

    const nearest = filteredStations.reduce((closest, station) =>
      station.distance < closest.distance ? station : closest,
    );

    setSelectedStation(nearest);
    moveMapTo(
      { latitude: nearest.latitude, longitude: nearest.longitude },
      0.01,
    );
    const index = filteredStations.findIndex(s => s.id === nearest.id);
    if (flatListRef.current && index !== -1) {
      flatListRef.current.scrollToIndex({ index, animated: true });
    }
  }, [currentPosition, filteredStations, moveMapTo]);

  const handleSelectStationFromMap = (station: StationWithDistance) => {
    hasAutoSelectedRef.current = true;
    setSelectedStation(station);
    const index = filteredStations.findIndex(s => s.id === station.id);
    if (flatListRef.current && index !== -1) {
      flatListRef.current.scrollToIndex({ index, animated: true });
    }
  };

  const handleSelectStationFromList = (station: StationWithDistance) => {
    hasAutoSelectedRef.current = true;
    setSelectedStation(station);
    moveMapTo(
      { latitude: station.latitude, longitude: station.longitude },
      0.01,
    );
  };

  const handleSelectFuel = (fuel: string) => {
    setSelectedFuel(fuel);
    setSelectedStation(null);
    saveSelectedFuel(fuel);
  };

  const handleToggleSort = () => {
    setSortOrder(prev => {
      const next = prev === 'asc' ? 'desc' : prev === 'desc' ? null : 'asc';
      saveSortOrder(next);
      return next;
    });
  };

  const handleToggleFavorites = () => {
    setShowOnlyFavorites(prev => {
      const next = !prev;
      saveShowOnlyFavorites(next);
      return next;
    });
  };

  const handleResetFilters = () => {
    setSelectedFuel('전체');
    setSelectedStation(null);
    setSearchKeyword('');
    setSortOrder(null);
    setShowOnlyFavorites(false);
    setFollowUserLocation(true);
    clearPersistedFilters();
  };

  const handleChangeKeyword = (text: string) => {
    setSearchKeyword(text);
    saveSearchKeyword(text);
  };

  const handleSelectKeywordAndSave = (keyword: string) => {
    setSearchKeyword(keyword);
    saveSearchKeyword(keyword);
    addRecentSearch(keyword);
  };

  const handleCloseInfoPanel = () => {
    setSelectedStation(null);
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const legendTextStyle = isDark ? styles.legendTextDark : styles.legendTextLight;

  return (
    <View
      style={[
        styles.container,
        isDark ? styles.containerDark : styles.containerLight,
      ]}
    >
      <StationMap
        mapRef={mapRef}
        stations={filteredStations}
        selectedStationId={selectedStation?.id ?? null}
        followUserLocation={followUserLocation}
        onDisableFollow={() => setFollowUserLocation(false)}
        onSelectStation={handleSelectStationFromMap}
      />

      <StationList
        listRef={flatListRef}
        stations={filteredStations}
        selectedStation={selectedStation}
        favorites={favorites}
        isDark={isDark}
        onSelectStation={handleSelectStationFromList}
        onOpenDirections={openGoogleMaps}
        onToggleFavorite={toggleFavorite}
      />

      <FilterBar
        isDark={isDark}
        selectedFuel={selectedFuel}
        sortOrder={sortOrder}
        showOnlyFavorites={showOnlyFavorites}
        followUserLocation={followUserLocation}
        onSelectFuel={handleSelectFuel}
        onToggleSort={handleToggleSort}
        onToggleFavorites={handleToggleFavorites}
        onToggleFollow={() => setFollowUserLocation(prev => !prev)}
        onReset={handleResetFilters}
      />

      <SearchBar
        isDark={isDark}
        searchKeyword={searchKeyword}
        suggestions={suggestions}
        recentSearches={recentSearches}
        onChangeKeyword={handleChangeKeyword}
        onSubmitKeyword={addRecentSearch}
        onSelectSuggestion={handleSelectKeywordAndSave}
        onSelectRecent={handleSelectKeywordAndSave}
        onDeleteRecent={deleteRecentSearch}
      />

      <InfoPanel
        station={selectedStation}
        isFavorite={
          selectedStation ? favorites.includes(selectedStation.id) : false
        }
        isDark={isDark}
        onOpenDirections={openGoogleMaps}
        onToggleFavorite={toggleFavorite}
        onClose={handleCloseInfoPanel}
      />

      {/* Price Legend */}
      <View style={styles.priceLegend}>
        <Text style={[styles.legendText, legendTextStyle]}>🟢 ¥150↓</Text>
        <Text style={[styles.legendText, legendTextStyle]}>🟠 ¥151~169</Text>
        <Text style={[styles.legendText, legendTextStyle]}>🔴 ¥170↑</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  containerDark: {
    backgroundColor: '#000',
  },
  containerLight: {
    backgroundColor: '#fff',
  },
  priceLegend: {
    position: 'absolute',
    bottom: 112,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendText: {
    fontSize: 12,
  },
  legendTextDark: {
    color: '#fff',
  },
  legendTextLight: {
    color: '#000',
  },
});

export default HomeScreen;
