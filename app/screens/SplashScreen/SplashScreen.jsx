import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Image } from 'react-native';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

const SplashScreen = () => {

    // Criando a navegação e atira la para dentro da variavel navigation
    const navigation = useNavigation();
    
    // Criando efeito de mudança de tela apos 5 segundos (5000 ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            navigation.navigate('LoginScreen');
        }, 5000);

        return () => clearTimeout(timer);
    }, [navigation]);
    
    return (
        <View style={styles.container}>
            <Image source={require('../../../assets/parasight-logo.png')} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#E8E8E8',
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default SplashScreen;