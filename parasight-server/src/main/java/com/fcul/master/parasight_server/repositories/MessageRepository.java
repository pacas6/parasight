package com.fcul.master.parasight_server.repositories;

import com.fcul.master.parasight_server.models.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface MessageRepository extends JpaRepository<Message, UUID> {

    // 1. CHAT REGIONAL: Buscar todas as mensagens de uma Zona específica
    // Ex: Mostrar chat da "Amadora"
    List<Message> findByZoneIdOrderByCreatedAtAsc(UUID zoneId);

    // 2. CHAT GLOBAL: Mensagens sem zona e sem destinatário
    List<Message> findByZoneIdIsNullAndRecipientIdIsNullOrderByCreatedAtAsc();

    // 3. CHAT PRIVADO: A conversa entre User A e User B (nos dois sentidos)
    @Query("SELECT m FROM Message m WHERE " +
            "(m.sender.id = :user1 AND m.recipient.id = :user2) OR " +
            "(m.sender.id = :user2 AND m.recipient.id = :user1) " +
            "ORDER BY m.createdAt ASC")
    List<Message> findPrivateConversation(@Param("user1") UUID user1Id,
                                          @Param("user2") UUID user2Id);

    // 4. LÓGICA DE JOGO (O "OUVIDO" DOS CLICKERS)
    // Conta o "ruído" (mensagens) numa zona num determinado intervalo de tempo.
    // Usado no InfectionLogicService para decidir se faz spawn de monstros.
    @Query("SELECT COUNT(m) FROM Message m WHERE m.zone.id = :zoneId AND m.createdAt >= :timeWindow")
    long countMessagesInZoneSince(@Param("zoneId") UUID zoneId,
                                  @Param("timeWindow") LocalDateTime timeWindow);
}