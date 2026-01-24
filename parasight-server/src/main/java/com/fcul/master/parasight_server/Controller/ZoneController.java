package com.fcul.master.parasight_server.Controller;

import com.fcul.master.parasight_server.models.Message;
import com.fcul.master.parasight_server.models.User;
import com.fcul.master.parasight_server.models.Zone;
import com.fcul.master.parasight_server.repositories.MessageRepository;
import com.fcul.master.parasight_server.repositories.UserRepository;
import com.fcul.master.parasight_server.repositories.ZoneRepository;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/zones")
public class ZoneController {

    @Autowired private ZoneRepository zoneRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private MessageRepository messageRepository;
    private final GeometryFactory geometryFactory = new GeometryFactory();

    // --- TESTE 9: LISTAR ---
    @GetMapping
    public List<Zone> getAllZones() {
        return zoneRepository.findAll();
    }

    // --- CORREÇÃO AQUI: CLASSE AUXILIAR PARA O JSON ---
    // Isto permite receber lat/lon simples e converter para Point
    public static class ZoneRequest {
        public String name;
        public String slug;
        public Integer radiusMeters;
        public Double lat;
        public Double lon;
    }

    @PostMapping
    public Zone createZone(@RequestBody ZoneRequest request) {
        Zone zone = new Zone();
        zone.setName(request.name);
        zone.setSlug(request.slug);
        zone.setRadiusMeters(request.radiusMeters);

        // Converte lat/lon para Geometria
        if (request.lat != null && request.lon != null) {
            zone.setCenterPoint(geometryFactory.createPoint(new Coordinate(request.lon, request.lat)));
        }

        return zoneRepository.save(zone);
    }
    // -----------------------------------------------------

    // --- TESTE 10: SUBSCREVER ---
    @PostMapping("/{zoneId}/subscribe")
    public Zone subscribeUser(@PathVariable UUID zoneId, @RequestParam UUID userId) {
        Zone zone = zoneRepository.findById(zoneId)
                .orElseThrow(() -> new RuntimeException("Zona não encontrada"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User não encontrado"));

        zone.getSubscribers().add(user);
        return zoneRepository.save(zone);
    }

    // --- TESTE 11: ENVIAR MENSAGEM (CHAT) ---
    @PostMapping("/{zoneId}/messages")
    public Message sendMessage(@PathVariable UUID zoneId, @RequestBody Message messageData) {
        Zone zone = zoneRepository.findById(zoneId).orElseThrow(() -> new RuntimeException("Zona não encontrada"));

        if (messageData.getSender() == null || messageData.getSender().getId() == null) {
            throw new RuntimeException("Sender ID é obrigatório");
        }
        User sender = userRepository.findById(messageData.getSender().getId())
                .orElseThrow(() -> new RuntimeException("Sender não encontrado"));

        Message msg = new Message();
        msg.setZone(zone);
        msg.setSender(sender);
        msg.setRecipient(null);
        msg.setContent(messageData.getContent());
        msg.setCreatedAt(LocalDateTime.now());

        return messageRepository.save(msg);
    }

    // --- TESTE 12: LER HISTÓRICO ---
    @GetMapping("/{zoneId}/messages")
    public List<Message> getZoneMessages(@PathVariable UUID zoneId) {
        return messageRepository.findByZoneIdOrderByCreatedAtAsc(zoneId);
    }

    // --- NOVO: TIMELINE GLOBAL ---
    @GetMapping("/timeline")
    public List<Message> getGlobalTimeline() {
        // Usa a query que criámos (certifica-te que está no MessageRepository)
        return messageRepository.findByZoneIdIsNullAndRecipientIdIsNullOrderByCreatedAtAsc();
        // Ou cria uma query findAllByOrderByCreatedAtDesc() se quiseres misturar tudo
    }
}