package com.fcul.master.parasight_server;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ParasightServerApplication {

	public static void main(String[] args) {
		SpringApplication.run(ParasightServerApplication.class, args);
	}

}
