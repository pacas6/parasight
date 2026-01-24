package com.fcul.master.parasight_server.Controller;

import com.fcul.master.parasight_server.AWS.S3Service;
import com.fcul.master.parasight_server.Enums.ReportType;
import com.fcul.master.parasight_server.models.*;
import com.fcul.master.parasight_server.repositories.*;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import java.util.Map;

@RestController
@RequestMapping("/api/map")
public class MapController {

    @Autowired private MapReportRepository reportRepository;
    @Autowired private PhotoRepository photoRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ZoneRepository zoneRepository;
    @Autowired private MessageRepository messageRepository;
    @Autowired private S3Service s3Service;

    private final GeometryFactory geometryFactory = new GeometryFactory();

    // Raio para Novas Zonas Automáticas (5km)
    private static final int DEFAULT_NEW_ZONE_RADIUS = 5000;

    @GetMapping("/reports")
    public List<MapReport> getReportsInRadius(@RequestParam double lat, @RequestParam double lon, @RequestParam double radius) {
        return reportRepository.findReportsWithinRadius(lat, lon, radius);
    }

    @PostMapping("/reports")
    public MapReport createReport(
            @RequestParam("userId") UUID userId,
            @RequestParam("description") String description,
            @RequestParam("type") String type,
            @RequestParam("lat") double lat,
            @RequestParam("lon") double lon,
            @RequestParam(value = "locationName", required = false) String locationName,
            @RequestParam(value = "file", required = false) MultipartFile file
    ) throws IOException {

        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));

        // 1. Criar Report Físico
        MapReport report = new MapReport();
        report.setUser(user);
        report.setDescription(description);
        report.setType(ReportType.valueOf(type));
        report.setLocation(geometryFactory.createPoint(new Coordinate(lon, lat)));

        MapReport savedReport = reportRepository.save(report);

        // 2. Upload da Foto (se existir) e Definição de Pontos Base
        int pointsEarned = 10; // Começa com 10 pontos base

        if (file != null && !file.isEmpty()) {
            String s3Url = s3Service.uploadFile(file);
            Photo photo = new Photo();
            photo.setUser(user);
            photo.setReport(savedReport);
            photo.setS3Url(s3Url);
            photo.setLocation(report.getLocation());
            photoRepository.save(photo);

            pointsEarned = 20; // Se tiver foto, ganha o dobro!
        }

        // --- NOVO: ATUALIZAR PONTUAÇÃO DO USER ---
        // Como tens Lombok @Data, usas o getPoints e setPoints
        user.setPoints(user.getPoints() + pointsEarned);
        userRepository.save(user); // IMPORTANTE: Gravar a alteração na BD

        System.out.println("🎉 User " + user.getUsername() + " subiu para " + user.getPoints() + " pontos!");

        // 3. Lógica Social Inteligente (Auto-Expandir)
        Zone targetZone = findClosestZone(lat, lon);

        // ... (O resto do teu código continua igual daqui para baixo) ...

        if (targetZone == null) {
            // ...
            targetZone = createNewZoneAutomatically(lat, lon, locationName);
        }

        if (targetZone != null) {
            // ... logica da mensagem ...
            Message timelinePost = new Message();
            timelinePost.setSender(user);
            timelinePost.setZone(targetZone);
            timelinePost.setContent(description);
            timelinePost.setReport(savedReport);
            timelinePost.setCreatedAt(LocalDateTime.now());
            messageRepository.save(timelinePost);

            subscribeUserToZone(targetZone, user);
        }

        return savedReport;
    }

    // --- MÉTODOS AUXILIARES ---

    private Zone findClosestZone(double reportLat, double reportLon) {
        List<Zone> allZones = zoneRepository.findAll();
        Zone bestZone = null;
        double minDist = Double.MAX_VALUE;

        for (Zone z : allZones) {
            if (z.getCenterPoint() != null) {
                double dist = distance(reportLat, reportLon, z.getCenterPoint().getY(), z.getCenterPoint().getX());
                // Usa o raio da zona ou 0 se for null
                double radius = z.getRadiusMeters() != null ? z.getRadiusMeters() : 0;

                if (dist <= radius && dist < minDist) {
                    bestZone = z;
                    minDist = dist;
                }
            }
        }
        return bestZone;
    }


    private Zone createNewZoneAutomatically(double lat, double lon, String frontendLocationName) {
        try {
            Zone newZone = new Zone();
            String finalName = null;

            // 1. Tenta usar o nome que vem do Frontend (se existir)
            if (frontendLocationName != null && !frontendLocationName.isEmpty()) {
                finalName = frontendLocationName;
            }
            // 2. Se não vier do Frontend, o Backend vai buscar à API (OSM)
            else {
                System.out.println("A obter nome da cidade via OpenStreetMap...");
                String osmName = getCityNameFromCoords(lat, lon);
                if (osmName != null) {
                    finalName = osmName;
                }
            }

            // Define o Nome da Zona
            if (finalName != null) {
                newZone.setName("Zona de Controlo: " + finalName);
                // Slug ex: amadora-a1b2
                newZone.setSlug(finalName.toLowerCase().replace(" ", "-") + "-" + UUID.randomUUID().toString().substring(0,4));
            } else {
                // Fallback se tudo falhar (sem net e sem frontend info)
                String code = String.format("%.2f|%.2f", lat, lon);
                newZone.setName("Setor " + code);
                newZone.setSlug("setor-" + UUID.randomUUID().toString().substring(0, 8));
            }

            newZone.setRadiusMeters(DEFAULT_NEW_ZONE_RADIUS);
            newZone.setCenterPoint(geometryFactory.createPoint(new Coordinate(lon, lat)));

            return zoneRepository.save(newZone);
        } catch (Exception e) {
            System.err.println("Erro ao criar zona automática: " + e.getMessage());
            return null;
        }
    }

    private void subscribeUserToZone(Zone zone, User user) {
        // Evita duplicados e subscreve o criador
        if (!zone.getSubscribers().contains(user)) {
            zone.getSubscribers().add(user);
            zoneRepository.save(zone);
        }
    }

    private double distance(double lat1, double lon1, double lat2, double lon2) {
        double R = 6371e3;
        double phi1 = lat1 * Math.PI/180, phi2 = lat2 * Math.PI/180;
        double dPhi = (lat2-lat1) * Math.PI/180, dLambda = (lon2-lon1) * Math.PI/180;
        double a = Math.sin(dPhi/2)*Math.sin(dPhi/2) + Math.cos(phi1)*Math.cos(phi2)*Math.sin(dLambda/2)*Math.sin(dLambda/2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    }

    // --- NOVO: REVERSE GEOCODING (OSM NOMINATIM) ---
    private String getCityNameFromCoords(double lat, double lon) {
        try {
            // API Gratuita do OpenStreetMap
            String url = String.format("https://nominatim.openstreetmap.org/reverse?format=json&lat=%s&lon=%s&zoom=10",
                    String.valueOf(lat).replace(",", "."),
                    String.valueOf(lon).replace(",", "."));

            RestTemplate restTemplate = new RestTemplate();

            // O OSM exige User-Agent, senão bloqueia o pedido
            HttpHeaders headers = new HttpHeaders();
            headers.add("User-Agent", "ParasightServerDemo/1.0");
            HttpEntity<String> entity = new HttpEntity<>("parameters", headers);

            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            Map<String, Object> body = response.getBody();

            if (body != null && body.get("address") instanceof Map) {
                Map<String, String> address = (Map<String, String>) body.get("address");

                // Tenta encontrar o nome mais relevante pela ordem
                if (address.get("city") != null) return address.get("city");
                if (address.get("town") != null) return address.get("town");
                if (address.get("village") != null) return address.get("village");
                if (address.get("municipality") != null) return address.get("municipality");
                if (address.get("suburb") != null) return address.get("suburb");
            }
        } catch (Exception e) {
            System.err.println("Erro no Geocoding: " + e.getMessage());
        }
        return null; // Se falhar (sem net), devolve null
    }
}