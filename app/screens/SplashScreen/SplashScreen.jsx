import React, { useEffect } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Image } from 'react-native';
import { StyleSheet } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

const SPLASH_DELAY_MS = 1400;

const SplashScreen = () => {

    // Criando a navegação e atira la para dentro da variavel navigation
    const navigation = useNavigation();
    const { user } = useAuth();
    
    // Sempre mostra a Splash primeiro; depois decide o fluxo.
    useEffect(() => {
        const timer = setTimeout(() => {
            (async () => {
                const nextRoute = 'OnboardingScreen';

                navigation.reset({
                    index: 0,
                    routes: [{ name: nextRoute }],
                });
            })();
        }, SPLASH_DELAY_MS);

        return () => clearTimeout(timer);
    }, [navigation, user]);
    
    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <Image source={require('../../../assets/parasight-logo.png')} />
            <ActivityIndicator style={styles.spinner} color={COLORS.accent} />
        </View>
    );
};

const COLORS = {
    bg: '#0B1F14',
    accent: '#BFE8B9',
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.bg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    spinner: {
        marginTop: 16,
    },
});

export default SplashScreen;