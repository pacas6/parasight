package com.fcul.master.parasight_server.Controller;

import com.fcul.master.parasight_server.models.User;
import com.fcul.master.parasight_server.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/leaderboard")
public class LeaderboardController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public List<User> getLeaderboard() {
        // Devolve todos os users, ordenados por pontos (do maior para o menor)
        return userRepository.findAll(Sort.by(Sort.Direction.DESC, "points"));
    }
}