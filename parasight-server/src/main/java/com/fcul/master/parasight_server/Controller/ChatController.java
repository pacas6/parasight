package com.fcul.master.parasight_server.Controller;

import com.fcul.master.parasight_server.models.Message;
import com.fcul.master.parasight_server.models.User;
import com.fcul.master.parasight_server.repositories.MessageRepository;
import com.fcul.master.parasight_server.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    @Autowired private MessageRepository messageRepository;
    @Autowired private UserRepository userRepository;

    // Enviar mensagem (Gera ruído para atrair Clickers!)
    @PostMapping
    public Message sendMessage(@RequestBody Message messagePayload, @RequestParam UUID userId) {
        User sender = userRepository.findById(userId).orElseThrow();
        messagePayload.setSender(sender);

        // Se mandares messagePayload.setZone(...), é chat regional
        return messageRepository.save(messagePayload);
    }

    // Ler mensagens Globais (para simplificar a demo)
    @GetMapping("/global")
    public List<Message> getGlobalMessages() {
        return messageRepository.findByZoneIdIsNullAndRecipientIdIsNullOrderByCreatedAtAsc();
    }
}