package com.fcul.master.parasight_server.Controller;

import com.fcul.master.parasight_server.AWS.S3Service;
import com.fcul.master.parasight_server.models.User;
import com.fcul.master.parasight_server.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private S3Service s3Service; // Adicionámos o S3 aqui

    // --- MUDANÇA: Agora aceita Multipart (Dados + Ficheiro) ---
    @PostMapping(value = "/register", consumes = "multipart/form-data")
    public User register(
            @RequestParam("username") String username,
            @RequestParam("email") String email,
            @RequestParam("passwordHash") String passwordHash,
            @RequestParam(value = "isLocationShared", required = false, defaultValue = "true") Boolean isLocationShared,
            @RequestParam(value = "file", required = false) MultipartFile file // A FOTO DE PERFIL
    ) throws IOException {

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordHash);
        user.setIsLocationShared(isLocationShared);

        // Se o user enviou foto, faz upload para a AWS
        if (file != null && !file.isEmpty()) {
            String photoUrl = s3Service.uploadFile(file);
            user.setProfileImageUrl(photoUrl); // Guarda o link no perfil
        }

        return userRepository.save(user);
    }

    @PostMapping("/login")
    public User login(@RequestBody LoginRequest loginData) { // <--- MUDA AQUI
        // Agora o loginData só tem email e password, não tenta preencher pontos
        return userRepository.findByEmail(loginData.getEmail())
                .orElseThrow(() -> new RuntimeException("User não encontrado"));
    }

    // Podes por isto no fim do ficheiro UserController.java ou criar um ficheiro LoginRequest.java
    public static class LoginRequest {
        private String email;
        private String passwordHash;

        // Getters e Setters
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPasswordHash() { return passwordHash; }
        public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    }
}