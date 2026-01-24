package com.fcul.master.parasight_server.services;

import com.fcul.master.parasight_server.models.Monster;
import com.fcul.master.parasight_server.repositories.MonsterRepository;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import tools.jackson.databind.JsonNode;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Service
public class InfectionLogicService {

    @Autowired private MonsterRepository monsterRepository;

    private final GeometryFactory geometryFactory = new GeometryFactory();
    private final Random random = new Random();
    private final RestTemplate restTemplate = new RestTemplate(); // Para chamar APIs externas

    // Definição dos "Hotspots" de Portugal
    private static class Hotspot {
        String name;
        double lat;
        double lon;
        double probability; // 0.0 a 1.0 (Probabilidade de ser escolhido)

        public Hotspot(String name, double lat, double lon, double probability) {
            this.name = name;
            this.lat = lat;
            this.lon = lon;
            this.probability = probability;
        }
    }

    private final List<Hotspot> hotspots = new ArrayList<>();

    public InfectionLogicService() {
        // Lisboa: 60% de chance (Capital, mais gente)
        hotspots.add(new Hotspot("Lisboa", 38.722, -9.139, 0.6));
        // Porto: 25% de chance
        hotspots.add(new Hotspot("Porto", 41.157, -8.629, 0.25));
        // Coimbra: 10% de chance
        hotspots.add(new Hotspot("Coimbra", 40.203, -8.410, 0.10));
        // Faro: 5% de chance
        hotspots.add(new Hotspot("Faro", 37.017, -7.930, 0.05));
    }

    // Corre a cada 60 segundos
    @Scheduled(fixedRate = 70000)
    public void runGameLoop() {
        System.out.println("--- GAME LOOP: MODO CAOS ATIVO (Espalhando infeção...) ---");

        // --- MUDANÇA: Gera 5 monstros de uma vez em cada ciclo ---
        for (int i = 0; i < 5; i++) {
            spawnMonsterWithRealData();
        }
    }

    private void spawnMonsterWithRealData() {
        // 1. Escolher Cidade (Baseado na probabilidade)
        Hotspot target = selectRandomCity();

        // 2. Obter Meteorologia REAL dessa cidade (API OpenMeteo)
        // Isto define o TIPO de monstro
        String weatherCode = getWeatherFromAPI(target.lat, target.lon);
        String monsterType = determineMonsterType(weatherCode);

        // 3. Verificar Hora de Ponta (Simulação de Trânsito/Barulho)
        // Isto define a QUANTIDADE ou AGRESSIVIDADE
        boolean isRushHour = checkRushHour();
        int health = isRushHour ? 200 : 100; // Monstros mais fortes na hora de ponta
        String attraction = isRushHour ? "TRAFFIC_NOISE" : "OPPORTUNITY";

        // 4. Criar o Monstro
        spawnInLocation(target, monsterType, health, attraction);
    }

    // --- LÓGICA DE SELEÇÃO PONDERADA ---
    private Hotspot selectRandomCity() {
        double val = random.nextDouble(); // 0.0 a 1.0
        double cumulative = 0.0;

        for (Hotspot h : hotspots) {
            cumulative += h.probability;
            if (val <= cumulative) {
                // Normaliza probabilidade para garantir que escolhemos um
                return h;
            }
        }
        return hotspots.get(0); // Fallback para Lisboa
    }

    // --- LÓGICA DE API REAL (OPEN METEO) ---
    private String getWeatherFromAPI(double lat, double lon) {
        try {
            // API Gratuita, sem chave
            String url = String.format("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s&current_weather=true",
                    lat, lon);

            // Faz o pedido
            JsonNode response = restTemplate.getForObject(url, JsonNode.class);

            // Extrai o código do tempo (WMO code)
            // 0=Limpo, 1-3=Nuvens, 45-48=Nevoeiro, 51+=Chuva
            int code = response.path("current_weather").path("weathercode").asInt();

            if (code >= 51) return "RAIN";
            if (code >= 45 && code <= 48) return "FOG";
            return "CLEAR";

        } catch (Exception e) {
            System.err.println("Falha na API Meteorologia: " + e.getMessage());
            return "CLEAR"; // Fallback
        }
    }

    private String determineMonsterType(String weather) {
        switch (weather) {
            case "RAIN":
                // Chuva confunde o som -> Clickers ficam malucos
                return "CLICKER";
            case "FOG":
                // Nevoeiro -> Stalkers escondem-se
                return "STALKER";
            default:
                // Tempo limpo -> Runners normais
                return "RUNNER";
        }
    }

    // --- SIMULAÇÃO DE TRÂNSITO ---
    private boolean checkRushHour() {
        LocalTime now = LocalTime.now();
        int hour = now.getHour();
        // Manhã (8-10) ou Tarde (17-20)
        return (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
    }

    private void spawnInLocation(Hotspot city, String type, int health, String attractedBy) {
        // Dispersão de 300-500 metros à volta do centro da cidade escolhida
        double randomLat = city.lat + (random.nextDouble() - 0.5) * 0.01;
        double randomLon = city.lon + (random.nextDouble() - 0.5) * 0.01;

        Monster monster = new Monster();
        monster.setInfectionStage(type);
        monster.setHealth(health);
        monster.setAttractedBy(attractedBy);
        monster.setLocation(geometryFactory.createPoint(new Coordinate(randomLon, randomLat)));

        monsterRepository.save(monster);

        System.out.println(">>> SPAWN REALIZADO <<<");
        System.out.println("📍 Cidade: " + city.name);
        System.out.println("🌦️ Fator Meteo: " + type + " (Detectado via API)");
        System.out.println("🚗 Fator Trânsito: " + attractedBy);
        System.out.println("-----------------------");
    }
}