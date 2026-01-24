package com.fcul.master.parasight_server.services;

import com.fcul.master.parasight_server.models.Monster;
import com.fcul.master.parasight_server.repositories.MonsterRepository;
import jakarta.annotation.PostConstruct;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
// Nota: O @Transactional aqui já não é estritamente necessário se estiver no Repo,
// mas mal não faz.
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class HordeService {

    @Autowired
    private MonsterRepository monsterRepository;

    private final GeometryFactory geometryFactory = new GeometryFactory();

    // --- 📍 LOCALIZAÇÃO: JARDIM DO CAMPO GRANDE (LISBOA) ---
    private final double CENTER_LAT = 38.7560;
    private final double CENTER_LON = -9.1560;

    // Raio para ocupar o jardim
    private final double RADIUS = 0.0025;

    private final int TOTAL_MONSTERS = 10;
    private final String PATROL_TAG = "PATROL_CAMPO_GRANDE";

    private double currentAngle = 0;

    @PostConstruct
    public void initHorde() {
        System.out.println("--- 🌳 A INICIALIZAR A HORDA DO CAMPO GRANDE ---");

        // Agora isto já não vai dar erro porque o Repositório tem @Transactional
        monsterRepository.deleteByAttractedBy(PATROL_TAG);

        for (int i = 0; i < TOTAL_MONSTERS; i++) {
            Monster m = new Monster();
            m.setInfectionStage("CLICKER");
            m.setHealth(2000);
            m.setAttractedBy(PATROL_TAG);
            m.setActive(true);
            m.setLocation(geometryFactory.createPoint(new Coordinate(CENTER_LON, CENTER_LAT)));

            monsterRepository.save(m);
        }
    }

    /*
    @Scheduled(fixedRate = 1000)

     */
    public void rotateHorde() {
        List<Monster> patrol = monsterRepository.findByAttractedBy(PATROL_TAG);

        if (patrol.isEmpty()) return;

        currentAngle += 8;
        if (currentAngle >= 360) currentAngle = 0;

        for (int i = 0; i < patrol.size(); i++) {
            Monster m = patrol.get(i);

            double offset = i * (360.0 / patrol.size());
            double radians = Math.toRadians(currentAngle + offset);

            double newLon = CENTER_LON + (RADIUS * Math.cos(radians));
            double newLat = CENTER_LAT + ((RADIUS * 0.85) * Math.sin(radians));

            m.setLocation(geometryFactory.createPoint(new Coordinate(newLon, newLat)));
            monsterRepository.save(m);
        }
    }
}