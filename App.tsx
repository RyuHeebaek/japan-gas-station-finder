import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Animated } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import * as Animatable from 'react-native-animatable';
import { useColorScheme } from 'react-native';
import {
    Alert,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    FlatList,
    TextInput,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { gasStations } from './data/gasStations';
import { useLocationTracking } from './hooks/useLocationTracking';
import { calculateDistanceKm } from './utils/distance';

type StationWithDistance = (typeof gasStations)[number] & {
    distance: number;
};

const App = () => {
    const scheme = useColorScheme();
    const isDark = scheme === 'dark';
    const [selectedFuel, setSelectedFuel] = useState<string>('전체');
    const [selectedStation, setSelectedStation] = useState<null | StationWithDistance>(null);
    const [favorites, setFavorites] = useState<string[]>([]);
    const [searchKeyword, setSearchKeyword] = useState<string>('');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
    const [showOnlyFavorites, setShowOnlyFavorites] = useState<boolean>(false);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const flatListRef = useRef<FlatList>(null);
    const hasAutoSelectedRef = useRef(false);
    const [panelAnim] = useState(new Animated.Value(0));
    const {
        currentPosition,
        followUserLocation,
        setFollowUserLocation,
        mapRef,
        moveMapTo,
    } = useLocationTracking();

    useEffect(() => {
        void loadFavorites();
        void loadRecentSearches();
        void loadPersistedState();
    }, []);

    // Filter and sort stations according to UI state (for rendering)
    // (auto-selection logic moved above, see new useEffect)
    // Load persisted UI state (fuel, sort, favoritesOnly, keyword)
    const loadPersistedState = async () => {
        const fuel = await AsyncStorage.getItem('SELECTED_FUEL');
        const sort = await AsyncStorage.getItem('SORT_ORDER');
        const favoritesOnly = await AsyncStorage.getItem('SHOW_ONLY_FAVORITES');
        const keyword = await AsyncStorage.getItem('SEARCH_KEYWORD');

        if (fuel) setSelectedFuel(fuel);
        if (sort === 'asc' || sort === 'desc') setSortOrder(sort);
        if (favoritesOnly === 'true') setShowOnlyFavorites(true);
        if (keyword) setSearchKeyword(keyword);
    };

    const openGoogleMaps = (latitude: number, longitude: number, name: string) => {
        const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&destination_place_id=${encodeURIComponent(
            name
        )}&travelmode=driving`;
        Linking.canOpenURL(url)
            .then((supported) => {
                if (supported) {
                    Linking.openURL(url);
                } else {
                    Alert.alert('구글 맵을 열 수 없습니다.');
                }
            })
            .catch((err) => console.error('구글맵 연결 실패:', err));
    };

    const toggleFavorite = async (stationId: string) => {
        const updatedFavorites = favorites.includes(stationId)
            ? favorites.filter((id) => id !== stationId)
            : [...favorites, stationId];
        setFavorites(updatedFavorites);
        await AsyncStorage.setItem('FAVORITES', JSON.stringify(updatedFavorites));
    };

    const loadFavorites = async () => {
        const saved = await AsyncStorage.getItem('FAVORITES');
        if (saved) setFavorites(JSON.parse(saved));
    };

    const loadRecentSearches = async () => {
        const saved = await AsyncStorage.getItem('RECENT_SEARCHES');
        if (saved) setRecentSearches(JSON.parse(saved));
    };

    const saveRecentSearch = async (keyword: string) => {
        const trimmed = keyword.trim();
        if (!trimmed) return;
        const updated = [trimmed, ...recentSearches.filter((k) => k !== trimmed)].slice(0, 5);
        setRecentSearches(updated);
        await AsyncStorage.setItem('RECENT_SEARCHES', JSON.stringify(updated));
    };

    // Filter and sort stations according to UI state (for rendering)
    const filteredStations = useMemo<StationWithDistance[]>(
        () =>
            gasStations
                .map((station) => ({
                    ...station,
                    distance: currentPosition
                        ? calculateDistanceKm(currentPosition, station)
                        : 0,
                }))
                .filter((station) => selectedFuel === '전체' || station.fuelType === selectedFuel)
                .filter((station) => station.name.includes(searchKeyword))
                .filter((station) => (showOnlyFavorites ? favorites.includes(station.id) : true))
                .sort((a, b) => {
                    if (sortOrder === 'asc') return a.price - b.price;
                    if (sortOrder === 'desc') return b.price - a.price;
                    return a.distance - b.distance;
                }),
        [currentPosition, selectedFuel, searchKeyword, showOnlyFavorites, favorites, sortOrder],
    );

    // Auto-select nearest station once on initial position acquisition
    useEffect(() => {
        if (!currentPosition || hasAutoSelectedRef.current) return;
        hasAutoSelectedRef.current = true;

        if (filteredStations.length === 0) return;

        const nearest = filteredStations.reduce((closest, station) =>
            station.distance < closest.distance ? station : closest,
        );

        setSelectedStation(nearest);
        moveMapTo({ latitude: nearest.latitude, longitude: nearest.longitude }, 0.01);
        const index = filteredStations.findIndex((s: StationWithDistance) => s.id === nearest.id);
        if (flatListRef.current && index !== -1) {
            flatListRef.current.scrollToIndex({ index, animated: true });
        }
    }, [currentPosition, filteredStations, moveMapTo]);

    // 상세정보 패널 슬라이드 애니메이션
    useEffect(() => {
        Animated.timing(panelAnim, {
            toValue: selectedStation ? 1 : 0,
            duration: 300,
            useNativeDriver: true,
        }).start();
    }, [selectedStation]);


    return (
        <View style={[styles.container, { backgroundColor: isDark ? '#000' : '#fff' }]}>
            <MapView
                ref={mapRef}
                style={styles.map}
                showsUserLocation={true}
                showsMyLocationButton={true}
                initialRegion={{
                    latitude: 35.6661,
                    longitude: 139.7041,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                }}
                onPanDrag={() => {
                    if (followUserLocation) {
                        setFollowUserLocation(false);
                    }
                }}
            >
                {filteredStations.map((station: StationWithDistance) => (
                    <Marker
                        key={station.id}
                        coordinate={{ latitude: station.latitude, longitude: station.longitude }}
                        title={station.name}
                        description={`${station.fuelType}: ¥${station.price}`}
                        onPress={() => {
                            hasAutoSelectedRef.current = true;
                            setSelectedStation(station);
                            // Scroll to the matching FlatList item
                            const index = filteredStations.findIndex((s: StationWithDistance) => s.id === station.id);
                            if (flatListRef.current && index !== -1) {
                                flatListRef.current.scrollToIndex({ index, animated: true });
                            }
                        }}
                        pinColor={selectedStation?.id === station.id ? '#007AFF' : '#E53935'}
                    />
                ))}
            </MapView>

            <FlatList
                ref={flatListRef}
                data={filteredStations}
                keyExtractor={(item: StationWithDistance) => item.id}
                style={[styles.stationList, { backgroundColor: isDark ? '#111' : '#fff' }]}
                contentContainerStyle={{ paddingBottom: 30 }}
                extraData={selectedStation}
                renderItem={({ item }: { item: StationWithDistance }) => (
                  <Animatable.View
                    animation={selectedStation?.id === item.id ? 'pulse' : undefined}
                    duration={300}
                  >
                    <TouchableOpacity
                      onPress={() => {
                        hasAutoSelectedRef.current = true;
                        setSelectedStation(item);
                        moveMapTo({ latitude: item.latitude, longitude: item.longitude }, 0.01);
                      }}
                      style={{ marginHorizontal: 12, marginVertical: 6 }}
                    >
                      <LinearGradient
                        colors={
                          selectedStation?.id === item.id
                            ? ['#e0f0ff', '#ffffff']
                            : ['#ffffff', '#f8f8f8']
                        }
                        style={[
                          styles.stationItem,
                          selectedStation?.id === item.id && styles.stationItemSelected,
                        ]}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={[styles.stationItemTitle, { color: isDark ? '#fff' : '#000' }]}>{item.name}</Text>
                          <Text style={[styles.stationItemDistance, { color: '#4A90E2' }]}>
                            📍 {item.distance.toFixed(2)} km
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                          <Text style={{ fontSize: 15, fontWeight: '500', color: isDark ? '#fff' : '#000' }}>
                            ⛽ {item.fuelType}
                          </Text>
                          <Text style={{
                            fontWeight: 'bold',
                            fontSize: 16,
                            color: item.price <= 150
                              ? 'green'
                              : item.price >= 170
                                ? 'red'
                                : 'orange'
                          }}>
                            ¥{item.price}
                          </Text>
                        </View>
                        <View style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 12,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: isDark ? '#333' : '#eee',
                        }}>
                          <TouchableOpacity onPress={() => openGoogleMaps(item.latitude, item.longitude, item.name)}>
                            <Text style={{ color: '#007AFF', fontWeight: 'bold', fontSize: 14 }}>길찾기</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => toggleFavorite(item.id)}>
                            <Text style={{ fontSize: 18 }}>
                              {favorites.includes(item.id) ? '⭐' : '☆'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animatable.View>
                )}
            />

            <View style={[
                styles.filterContainer,
                { backgroundColor: isDark ? '#181818' : 'white', shadowColor: isDark ? '#000' : '#000' }
            ]}>
                {['전체', '레귤러', '하이옥탄', '디젤'].map((type) => (
                    <TouchableOpacity
                        key={type}
                        onPress={() => {
                            setSelectedFuel(type);
                            setSelectedStation(null);
                            AsyncStorage.setItem('SELECTED_FUEL', type);
                        }}
                        style={[
                            styles.fuelButton,
                            selectedFuel === type && styles.fuelButtonSelected,
                            { backgroundColor: selectedFuel === type ? '#007AFF' : isDark ? '#282828' : '#f2f2f2' }
                        ]}
                    >
                        <Text style={{ color: selectedFuel === type ? '#fff' : (isDark ? '#fff' : '#000') }}>{type}</Text>
                    </TouchableOpacity>
                ))}

                <TouchableOpacity
                    onPress={() => setSortOrder((prev) => {
                        const next = prev === 'asc' ? 'desc' : prev === 'desc' ? null : 'asc';
                        if (next) {
                            AsyncStorage.setItem('SORT_ORDER', next);
                        } else {
                            AsyncStorage.removeItem('SORT_ORDER');
                        }
                        return next;
                    })}
                    style={[
                        styles.fuelButton,
                        sortOrder && styles.fuelButtonSelected,
                        { backgroundColor: sortOrder ? '#007AFF' : isDark ? '#282828' : '#f2f2f2' }
                    ]}
                >
                    <Text style={{ color: sortOrder ? '#fff' : (isDark ? '#fff' : '#000') }}>
                        {sortOrder === 'asc' ? '가격 ↑' : sortOrder === 'desc' ? '가격 ↓' : '가격'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => setShowOnlyFavorites((prev) => {
                        AsyncStorage.setItem('SHOW_ONLY_FAVORITES', (!prev).toString());
                        return !prev;
                    })}
                    style={[
                        styles.fuelButton,
                        showOnlyFavorites && styles.fuelButtonSelected,
                        { backgroundColor: showOnlyFavorites ? '#007AFF' : isDark ? '#282828' : '#f2f2f2' }
                    ]}
                >
                    <Text style={{ color: showOnlyFavorites ? '#fff' : (isDark ? '#fff' : '#000') }}>⭐ 즐겨찾기</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => setFollowUserLocation((prev) => !prev)}
                    style={[
                        styles.fuelButton,
                        followUserLocation && styles.fuelButtonSelected,
                        { backgroundColor: followUserLocation ? '#007AFF' : isDark ? '#282828' : '#f2f2f2' }
                    ]}
                >
                    <Text style={{ color: followUserLocation ? '#fff' : (isDark ? '#fff' : '#000') }}>
                        {followUserLocation ? '따라가기 ON' : '따라가기 OFF'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => {
                        setSelectedFuel('전체');
                        setSelectedStation(null);
                        setSearchKeyword('');
                        setSortOrder(null);
                        setShowOnlyFavorites(false);
                        setFollowUserLocation(true);
                        AsyncStorage.multiRemove([
                            'SELECTED_FUEL',
                            'SORT_ORDER',
                            'SHOW_ONLY_FAVORITES',
                            'SEARCH_KEYWORD',
                        ]);
                    }}
                    style={[styles.fuelButton, { backgroundColor: isDark ? '#282828' : '#f2f2f2' }]}
                >
                    <Text style={{ color: isDark ? '#fff' : '#000' }}>초기화</Text>
                </TouchableOpacity>
            </View>

            <TextInput
                style={[
                    styles.searchInput,
                    {
                        backgroundColor: isDark ? '#222' : '#fff',
                        color: isDark ? '#fff' : '#000',
                        borderColor: isDark ? '#444' : '#ccc'
                    }
                ]}
                placeholder="주유소 이름 검색"
                placeholderTextColor={isDark ? '#aaa' : '#888'}
                returnKeyType="search"
                value={searchKeyword}
                onChangeText={(text) => {
                    setSearchKeyword(text);
                    AsyncStorage.setItem('SEARCH_KEYWORD', text);
                }}
                onSubmitEditing={(e) => {
                    saveRecentSearch(e?.nativeEvent?.text ?? searchKeyword);
                }}
            />

            {searchKeyword.length > 0 && (
                <View style={{
                    position: 'absolute',
                    top: 150,
                    left: 20,
                    right: 20,
                    backgroundColor: isDark ? '#222' : '#fff',
                    borderRadius: 8,
                    padding: 6,
                    shadowColor: '#000',
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                    elevation: 3,
                }}>
                    {gasStations.filter(s => s.name.includes(searchKeyword)).slice(0, 5).map(s => (
                        <TouchableOpacity
                            key={s.id}
                            onPress={() => {
                                setSearchKeyword(s.name);
                                AsyncStorage.setItem('SEARCH_KEYWORD', s.name);
                                saveRecentSearch(s.name);
                            }}
                            style={{ paddingVertical: 4 }}
                        >
                            <Text style={{ color: isDark ? '#fff' : '#000' }}>{s.name}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {recentSearches.length > 0 && (
                <View style={styles.recentSearchesContainer}>
                    {recentSearches.map((keyword: string) => {
                        const isSelected = searchKeyword === keyword;
                        const chipBgStyle = isSelected
                            ? isDark
                                ? styles.recentChipSelectedDark
                                : styles.recentChipSelectedLight
                            : isDark
                                ? styles.recentChipDark
                                : styles.recentChipLight;
                        return (
                            <View key={keyword} style={[styles.recentChip, chipBgStyle]}>
                                <TouchableOpacity
                                    onPress={() => {
                                        setSearchKeyword(keyword);
                                        AsyncStorage.setItem('SEARCH_KEYWORD', keyword);
                                        saveRecentSearch(keyword);
                                    }}
                                    style={styles.recentChipKeywordButton}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${keyword} 검색`}
                                >
                                    <Text style={isDark ? styles.recentChipTextDark : styles.recentChipTextLight}>
                                        {keyword}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => {
                                        const updated = recentSearches.filter(k => k !== keyword);
                                        setRecentSearches(updated);
                                        AsyncStorage.setItem('RECENT_SEARCHES', JSON.stringify(updated));
                                    }}
                                    style={styles.recentChipDeleteButton}
                                    hitSlop={{ top: 6, bottom: 6, left: 0, right: 6 }}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${keyword} 삭제`}
                                >
                                    <Text style={styles.recentChipDeleteText}>✕</Text>
                                </TouchableOpacity>
                            </View>
                        );
                    })}
                </View>
            )}

            <Animated.View
                pointerEvents={selectedStation ? 'auto' : 'none'}
                style={[
                    styles.infoPanel,
                    {
                        backgroundColor: isDark ? '#181818' : '#fff',
                        transform: [
                            {
                                translateY: panelAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [300, 0],
                                }),
                            },
                        ],
                        opacity: panelAnim,
                    },
                ]}
            >
                {selectedStation && (
                    <>
                        <Text style={[styles.infoTitle, { color: isDark ? '#fff' : '#000' }]}>{selectedStation.name}</Text>
                        <Text style={{ marginBottom: 4, color: isDark ? '#fff' : '#000' }}>
                            {selectedStation.fuelType} - ¥{selectedStation.price}
                        </Text>
                        <Text style={{ fontSize: 13, color: isDark ? '#aaa' : '#666' }}>
                            📍 {selectedStation.distance.toFixed(2)} km 거리
                        </Text>
                        <TouchableOpacity
                            style={styles.directionsButton}
                            onPress={() =>
                                openGoogleMaps(
                                    selectedStation.latitude,
                                    selectedStation.longitude,
                                    selectedStation.name
                                )
                            }
                        >
                            <Text style={styles.directionsButtonText}>길찾기</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => toggleFavorite(selectedStation.id)}>
                            <Text style={{ textAlign: 'right', color: '#888', marginTop: 10 }}>
                                {favorites.includes(selectedStation.id) ? '⭐ 즐겨찾기 해제' : '☆ 즐겨찾기 추가'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => {
                                setSelectedStation(null);
                                flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
                            }}
                        >
                            <Text style={{ textAlign: 'right', color: '#888', marginTop: 10 }}>닫기</Text>
                        </TouchableOpacity>
                    </>
                )}
            </Animated.View>

            {/* Price Legend */}
            <View style={{
                position: 'absolute',
                bottom: 112,
                left: 12,
                right: 12,
                flexDirection: 'row',
                justifyContent: 'space-around',
            }}>
                <Text style={{ fontSize: 12, color: isDark ? '#fff' : '#000' }}>🟢 ¥150↓</Text>
                <Text style={{ fontSize: 12, color: isDark ? '#fff' : '#000' }}>🟠 ¥151~169</Text>
                <Text style={{ fontSize: 12, color: isDark ? '#fff' : '#000' }}>🔴 ¥170↑</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    map: { flex: 1 },
    filterContainer: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: 'white',
        padding: 10,
        borderRadius: 8,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
    },
    fuelButton: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: '#f2f2f2',
        borderRadius: 6,
        marginHorizontal: 4,
    },
    fuelButtonSelected: {
        backgroundColor: '#007AFF',
    },
    searchInput: {
        position: 'absolute',
        top: 110,
        left: 20,
        right: 20,
        backgroundColor: 'white',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#ccc',
    },
    infoPanel: {
        position: 'absolute',
        bottom: 30,
        left: 20,
        right: 20,
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 10,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 5,
    },
    infoTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    directionsButton: {
        marginTop: 10,
        backgroundColor: '#4A90E2',
        paddingVertical: 8,
        borderRadius: 6,
        alignItems: 'center',
    },
    directionsButtonText: {
        color: 'white',
        fontWeight: 'bold',
    },
    stationList: {
        position: 'absolute',
        bottom: 130,
        left: 0,
        right: 0,
        maxHeight: 180,
        backgroundColor: 'white',
    },
    stationItem: {
        padding: 16,
        borderBottomWidth: 0,
        backgroundColor: '#fff',
        borderRadius: 12,
        marginHorizontal: 12,
        marginVertical: 6,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    stationItemSelected: {
        backgroundColor: '#e6f0ff',
        borderColor: '#007AFF',
        borderWidth: 1,
    },
    stationItemTitle: {
        fontWeight: 'bold',
        fontSize: 16,
        marginBottom: 2,
    },
    stationItemDistance: {
        color: '#4A90E2',
        fontSize: 13,
        fontWeight: '500',
    },
    recentSearchesContainer: {
        position: 'absolute',
        top: 160,
        left: 20,
        right: 20,
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    recentChip: {
        borderRadius: 14,
        marginRight: 6,
        marginBottom: 6,
        flexDirection: 'row',
        alignItems: 'center',
    },
    recentChipLight: {
        backgroundColor: '#eee',
    },
    recentChipDark: {
        backgroundColor: '#222',
    },
    recentChipSelectedLight: {
        backgroundColor: '#cce5ff',
    },
    recentChipSelectedDark: {
        backgroundColor: '#225577',
    },
    recentChipKeywordButton: {
        paddingVertical: 4,
        paddingLeft: 10,
        paddingRight: 6,
    },
    recentChipDeleteButton: {
        paddingVertical: 4,
        paddingLeft: 4,
        paddingRight: 10,
    },
    recentChipTextDark: {
        color: '#fff',
    },
    recentChipTextLight: {
        color: '#000',
    },
    recentChipDeleteText: {
        color: '#888',
    },
});

export default App;
