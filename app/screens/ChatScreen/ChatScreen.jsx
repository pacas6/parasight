import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Feather from "react-native-feather";
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS } from '../../theme/colors';
import { apiGetZones, apiSubscribeToZone } from '../../api/zones';

const ChatScreen = () => {

    const navigation = useNavigation();
    const [mode, setMode] = useState('regional'); // 'global' | 'regional'
    const { user } = useAuth();

    const [query, setQuery] = useState('');
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [subscribingId, setSubscribingId] = useState('');

    const loadZones = useCallback(async () => {
        setError('');
        setLoading(true);
        try {
            const data = await apiGetZones();
            const list = Array.isArray(data) ? data : (data?.zones || data?.data || []);
            setZones(Array.isArray(list) ? list : []);
        } catch (e) {
            setError(e?.message || 'Não foi possível carregar as zonas.');
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            if (mode === 'regional') loadZones();
        }, [loadZones, mode])
    );

    const filteredZones = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return zones;
        return zones.filter((z) =>
            String(z?.name || '').toLowerCase().includes(q) ||
            String(z?.slug || '').toLowerCase().includes(q)
        );
    }, [query, zones]);

    const isSubscribed = useCallback((zone) => {
        const subs = zone?.subscribers || [];
        if (!user?.id || !Array.isArray(subs)) return false;
        return subs.some((u) => String(u?.id) === String(user.id));
    }, [user?.id]);

    const handleSubscribe = useCallback(async (zone) => {
        if (!user?.id) {
            setError('Inicia sessão para subscrever.');
            return;
        }
        if (!zone?.id) return;
        setError('');
        setSubscribingId(String(zone.id));
        try {
            await apiSubscribeToZone({ zoneId: zone.id, userId: user.id });
            await loadZones();
        } catch (e) {
            setError(e?.message || 'Não foi possível subscrever.');
        } finally {
            setSubscribingId('');
        }
    }, [loadZones, user?.id]);

    const handleOpenChat = (chat) => {
        navigation.navigate('ChatDetail', {
            zoneId: chat.id,
            title: chat.title || chat.name,
            zone: chat,
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.body}>
                {user && (
                    <View style={styles.userInfoBar}>
                        <Text style={styles.userInfoText}>Autenticado como {user.email}</Text>
                    </View>
                )}
                <View style={styles.toggleContainer}>
                    <TouchableOpacity
                        style={[styles.toggleButton, mode === 'global' && styles.toggleButtonActive]}
                        onPress={() => setMode('global')}
                    >
                        <Text style={[styles.toggleText, mode === 'global' && styles.toggleTextActive]}>Global</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.toggleButton, mode === 'regional' && styles.toggleButtonActive]}
                        onPress={() => setMode('regional')}
                    >
                        <Text style={[styles.toggleText, mode === 'regional' && styles.toggleTextActive]}>Regional</Text>
                    </TouchableOpacity>
                </View>
                {mode === 'regional' && (
                    <View style={styles.searchBarContainer}>
                        <View style={styles.searchBar}>
                            <Feather.Search width={16} height={16} color={COLORS.placeholder} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Procurar zonas..."
                                placeholderTextColor={COLORS.placeholder}
                                value={query}
                                onChangeText={setQuery}
                            />
                        </View>
                    </View>
                )}
                <View style={styles.chatList}>
                    {mode === 'global' ? (
                        <TouchableOpacity
                            style={styles.globalCard}
                            onPress={() => handleOpenChat({ id: 'global', title: 'Chat Global' })}
                        >
                            <View style={styles.avatarContainer}>
                                <View style={[styles.avatarCircle, styles.avatarCircleGlobal]}>
                                    <Feather.Globe width={22} height={22} color="#ffffff" />
                                </View>
                            </View>
                            <View style={styles.chatItemTextContainer}>
                                <Text style={styles.chatTitleGlobal}>Chat Global</Text>
                                <Text style={styles.chatDescriptionGlobal} numberOfLines={2}>
                                    Conversa com caçadores do país inteiro. Partilhe alertas gerais e tendências.
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ) : (
                        <FlatList
                            data={filteredZones}
                            keyExtractor={(item) => String(item.id)}
                            contentContainerStyle={styles.chatListContent}
                            ItemSeparatorComponent={() => <View style={styles.separator} />}
                            ListHeaderComponent={
                                <>
                                    <View style={styles.headerRow}>
                                        <Text style={styles.sectionTitle}>Zonas próximas</Text>
                                        <TouchableOpacity style={styles.refreshButton} onPress={loadZones} disabled={loading}>
                                            <Feather.RefreshCcw width={16} height={16} color={COLORS.mutedText} />
                                        </TouchableOpacity>
                                    </View>
                                    {error ? (
                                        <View style={styles.errorBox}>
                                            <Text style={styles.errorText}>{error}</Text>
                                        </View>
                                    ) : null}
                                    {loading ? (
                                        <View style={styles.loadingRow}>
                                            <ActivityIndicator color={COLORS.accent} />
                                            <Text style={styles.loadingText}>A carregar zonas…</Text>
                                        </View>
                                    ) : null}
                                </>
                            }
                            renderItem={({ item }) => {
                                const subscribed = isSubscribed(item);
                                const count = Array.isArray(item?.subscribers) ? item.subscribers.length : 0;
                                const title = item?.name || 'Zona';
                                const subtitle = `${count} subscritor${count === 1 ? '' : 'es'} · raio ${item?.radiusMeters || 0}m`;

                                return (
                                    <TouchableOpacity style={styles.chatItem} onPress={() => handleOpenChat(item)}>
                                        <View style={styles.avatarContainer}>
                                            <View style={styles.avatarCircle}>
                                                <Text style={styles.avatarText}>{String(title).charAt(0).toUpperCase()}</Text>
                                            </View>
                                        </View>
                                        <View style={styles.chatItemTextContainer}>
                                            <Text style={styles.chatTitle}>{title}</Text>
                                            <Text style={styles.chatDescription} numberOfLines={1}>{subtitle}</Text>
                                        </View>
                                        <View style={styles.chatMeta}>
                                            {subscribed ? (
                                                <View style={styles.subscribedPill}>
                                                    <Text style={styles.subscribedText}>Subscrito</Text>
                                                </View>
                                            ) : (
                                                <TouchableOpacity
                                                    style={[styles.subscribeButton, (!user?.id || subscribingId === String(item.id)) && styles.subscribeButtonDisabled]}
                                                    onPress={() => handleSubscribe(item)}
                                                    disabled={!user?.id || subscribingId === String(item.id)}
                                                >
                                                    <Text style={styles.subscribeButtonText}>{subscribingId === String(item.id) ? '…' : 'Subscrever'}</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                );
                            }}
                            ListEmptyComponent={
                                loading ? null : (
                                    <View style={styles.emptyContainer}>
                                        <Text style={styles.emptyText}>Sem zonas para mostrar.</Text>
                                    </View>
                                )
                            }
                        />
                    )}
                </View>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.bg,
    },
    body: {
        flex: 1,
        width: '100%',
        backgroundColor: COLORS.bg,
    },
    userInfoBar: {
        marginHorizontal: 18,
        marginTop: 10,
        marginBottom: 6,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 14,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    userInfoText: {
        color: COLORS.mutedText,
        fontSize: 13,
    },
    toggleContainer: {
        flexDirection: 'row',
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        padding: 2,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    toggleButton: {
        paddingVertical: 6,
        paddingHorizontal: 18,
        borderRadius: 18,
    },
    toggleButtonActive: {
        backgroundColor: COLORS.accentSoft,
    },
    toggleText: {
        fontSize: 13,
        color: COLORS.mutedText,
        fontWeight: '500',
    },
    toggleTextActive: {
        color: COLORS.text,
        fontWeight: '800',
    },
    searchBarContainer: {
        width: '100%',
        backgroundColor: COLORS.bg,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 18,
    },
    searchBar: {
        width: '100%',
        height: 35,
        backgroundColor: COLORS.surface,
        borderRadius: 15,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchInput: {
        flex: 1,
        marginLeft: 6,
        fontSize: 14,
        color: COLORS.text,
    },
    chatList: {
        flex: 1,
        width: '100%',
        backgroundColor: COLORS.bg,
    },
    chatListContent: {
        paddingHorizontal: 18,
        paddingVertical: 12,
    },
    chatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    avatarContainer: {
        marginRight: 12,
    },
    avatarCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: COLORS.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: COLORS.borderStrong,
    },
    avatarText: {
        color: COLORS.text,
        fontSize: 18,
        fontWeight: 'bold',
    },
    chatItemTextContainer: {
        flex: 1,
        marginRight: 8,
    },
    chatTitle: {
        color: COLORS.text,
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    chatDescription: {
        color: COLORS.mutedText,
        fontSize: 13,
    },
    chatMeta: {
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        height: 40,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 2,
        marginBottom: 10,
    },
    sectionTitle: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: '800',
    },
    refreshButton: {
        padding: 8,
        borderRadius: 12,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    loadingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 6,
        paddingVertical: 10,
    },
    loadingText: {
        color: COLORS.mutedText,
        fontSize: 13,
    },
    errorBox: {
        padding: 10,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 70, 70, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 70, 70, 0.20)',
        marginBottom: 10,
    },
    errorText: {
        color: COLORS.mutedText,
        fontSize: 13,
    },
    subscribeButton: {
        paddingVertical: 7,
        paddingHorizontal: 10,
        borderRadius: 12,
        backgroundColor: COLORS.accentSoft,
        borderWidth: 1,
        borderColor: COLORS.borderStrong,
    },
    subscribeButtonDisabled: {
        opacity: 0.6,
    },
    subscribeButtonText: {
        color: COLORS.text,
        fontSize: 12,
        fontWeight: '800',
    },
    subscribedPill: {
        paddingVertical: 7,
        paddingHorizontal: 10,
        borderRadius: 12,
        backgroundColor: 'rgba(43, 255, 123, 0.10)',
        borderWidth: 1,
        borderColor: 'rgba(43, 255, 123, 0.22)',
    },
    subscribedText: {
        color: COLORS.text,
        fontSize: 12,
        fontWeight: '800',
    },
    emptyContainer: {
        paddingVertical: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        color: COLORS.mutedText,
        fontSize: 14,
    },
    unreadBadgeText: {
        color: COLORS.ink,
        fontSize: 11,
        fontWeight: 'bold',
    },
    separator: {
        height: 1,
        marginLeft: 68,
        backgroundColor: 'transparent',
    },
    globalCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 16,
        marginHorizontal: 18,
        marginTop: 12,
        borderRadius: 18,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    avatarCircleGlobal: {
        backgroundColor: COLORS.accent,
    },
    chatTitleGlobal: {
        color: COLORS.text,
        fontSize: 16,
        fontWeight: '800',
        marginBottom: 4,
    },
    chatDescriptionGlobal: {
        color: COLORS.mutedText,
        fontSize: 13,
        lineHeight: 18,
    },
});

export default ChatScreen;