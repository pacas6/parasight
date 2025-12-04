import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Feather from "react-native-feather";
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const CHATS = [
    { id: 'telheiras', title: 'Alerta Telheiras', description: 'Comunidade de Telheiras em vigia.', short: 'Último alerta há 5 min' },
    { id: 'campo_grande', title: 'Alerta Campo Grande', description: 'Alertas junto ao jardim e estação.', short: 'Movimento estranho no jardim' },
    { id: 'amadora', title: 'Alerta Amadora', description: 'Reboleira, Venteira e arredores.', short: 'Novo avistamento na Reboleira' },
    { id: 'odivelas', title: 'Alerta Odivelas', description: 'Linha amarela e zona centro.', short: 'Monstro perto da estação' },
];

const ChatScreen = () => {

    const navigation = useNavigation();
    const [mode, setMode] = useState('regional'); // 'global' | 'regional'
    const { user } = useAuth();

    const handleOpenChat = (chat) => {
        navigation.navigate('ChatDetail', {
            chatId: chat.id,
            title: chat.title,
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
                            <Feather.Search width={16} height={16} color="#999" />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Procurar zonas..."
                                placeholderTextColor="#999"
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
                                <Text style={styles.chatTitle}>Chat Global</Text>
                                <Text style={styles.chatDescription} numberOfLines={2}>
                                    Conversa com caçadores do país inteiro. Partilhe alertas gerais e tendências.
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ) : (
                        <FlatList
                            data={CHATS}
                            keyExtractor={(item) => item.id}
                            contentContainerStyle={styles.chatListContent}
                            ItemSeparatorComponent={() => <View style={styles.separator} />}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={styles.chatItem} onPress={() => handleOpenChat(item)}>
                                    <View style={styles.avatarContainer}>
                                        <View style={styles.avatarCircle}>
                                            <Text style={styles.avatarText}>{item.title.replace('Alerta ', '').charAt(0)}</Text>
                                        </View>
                                    </View>
                                    <View style={styles.chatItemTextContainer}>
                                        <Text style={styles.chatTitle}>{item.title}</Text>
                                        <Text style={styles.chatDescription} numberOfLines={1}>{item.short}</Text>
                                    </View>
                                    <View style={styles.chatMeta}>
                                        <Text style={styles.chatTime}>Agora</Text>
                                        <View style={styles.unreadBadge}>
                                            <Text style={styles.unreadBadgeText}>3</Text>
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            )}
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
        backgroundColor: '#ffffff',
    },
    body: {
        flex: 1,
        width: '100%',
        backgroundColor: '#ffffff',
    },
    toggleContainer: {
        flexDirection: 'row',
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
        backgroundColor: '#f0f0f5',
        borderRadius: 20,
        padding: 2,
    },
    toggleButton: {
        paddingVertical: 6,
        paddingHorizontal: 18,
        borderRadius: 18,
    },
    toggleButtonActive: {
        backgroundColor: '#ffffff',
    },
    toggleText: {
        fontSize: 13,
        color: '#666',
        fontWeight: '500',
    },
    toggleTextActive: {
        color: '#000',
    },
    searchBarContainer: {
        width: '100%',
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    searchBar: {
        width: '100%',
        height: 35,
        backgroundColor: '#f0f0f5',
        borderRadius: 15,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
    },
    searchInput: {
        flex: 1,
        marginLeft: 6,
        fontSize: 14,
        color: '#111',
    },
    chatList: {
        flex: 1,
        width: '100%',
        backgroundColor: '#ffffff',
    },
    chatListContent: {
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    chatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        backgroundColor: '#ffffff',
    },
    avatarContainer: {
        marginRight: 12,
    },
    avatarCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#e0e4ff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: '#111',
        fontSize: 18,
        fontWeight: 'bold',
    },
    chatItemTextContainer: {
        flex: 1,
        marginRight: 8,
    },
    chatTitle: {
        color: '#111',
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    chatDescription: {
        color: '#555',
        fontSize: 13,
    },
    chatMeta: {
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        height: 40,
    },
    chatTime: {
        color: '#999',
        fontSize: 11,
    },
    unreadBadge: {
        marginTop: 4,
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#3d7cff',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    unreadBadgeText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: 'bold',
    },
    separator: {
        height: 1,
        marginLeft: 68,
        backgroundColor: '#ececf0',
    },
    globalCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    avatarCircleGlobal: {
        backgroundColor: '#3d7cff',
    },
});

export default ChatScreen;