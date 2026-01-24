package com.fcul.master.parasight_server.Controller;

import com.fcul.master.parasight_server.models.Photo;
import com.fcul.master.parasight_server.models.User;
import com.fcul.master.parasight_server.repositories.PhotoRepository;
import com.fcul.master.parasight_server.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PhotoRepository photoRepository;

    // 1. Obter Perfil do User (Foto de perfil, nome, email)
    @GetMapping("/{id}")
    public ResponseEntity<User> getUserProfile(@PathVariable UUID id) {
        return userRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // 2. A GRELHA DE FOTOS (Histórico do User)
    // O telemóvel chama isto para montar a galeria "My Photos"
    @GetMapping("/{id}/grid")
    public ResponseEntity<List<Photo>> getUserPhotoGrid(@PathVariable UUID id) {
        List<Photo> userPhotos = photoRepository.findByUserId(id);
        return ResponseEntity.ok(userPhotos);
    }
}