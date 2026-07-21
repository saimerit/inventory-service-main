@echo off
set "JAVA_HOME=C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\jbr"
"C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\plugins\maven\lib\maven3\bin\mvn.cmd" -f "%~dp0..\invoice-service\pom.xml" spring-boot:run > "%~dp0..\logs\invoice-service.log" 2>&1
