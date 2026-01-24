package com.fcul.master.parasight_server.Controller;

import com.fcul.master.parasight_server.models.Monster;
import com.fcul.master.parasight_server.repositories.MonsterRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/game")
public class GameController {

    @Autowired
    private MonsterRepository monsterRepository;

    // O Frontend chama isto a cada 5 segundos (Polling)
    // Exemplo: GET /api/game/monsters?lat=38.7&lon=-9.1&radius=500
    @GetMapping("/monsters")
    public List<Monster> getMonstersNearby(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "1000") double radius // Raio em metros
    ) {
        // Nota: Certifica-te que tens o método findMonstersNearby no Repository
        // Se não tiveres, usa o findAll() para a demo ser mais simples:
        return monsterRepository.findAll();
    }

    @GetMapping("/horde")
    public List<Monster> getPatrolHorde() {
        // Usa a mesma TAG que definimos no HordeService
        return monsterRepository.findByAttractedBy("PATROL_CAMPO_GRANDE");
    }
}