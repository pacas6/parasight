package com.fcul.master.parasight_server.AWS;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.util.UUID;

@Service
public class S3Service {

    @Autowired(required = false)
    private S3Client s3Client; // Configurado via Bean (pode estar ausente em testes/dev)

    @Value("${aws.bucketName}")
    private String bucketName;

    public String uploadFile(MultipartFile file) throws IOException {
        if (s3Client == null) {
            throw new IllegalStateException("S3 is not configured (missing AWS credentials). Set aws.accessKeyId/aws.secretAccessKey.");
        }

        String fileName = UUID.randomUUID() + "_" + file.getOriginalFilename();

        PutObjectRequest putOb = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(fileName)
                .acl("public-read") // Cuidado com permissões na vida real
                .build();

        s3Client.putObject(putOb, RequestBody.fromBytes(file.getBytes()));

        // Retorna o URL direto
        return "https://" + bucketName + ".s3.amazonaws.com/" + fileName;
    }
}